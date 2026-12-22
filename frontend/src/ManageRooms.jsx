import React, { useState, useEffect } from 'react';
import { 
    ArrowLeft, 
    Plus, 
    Search, 
    Edit2, 
    Users, 
    Tag,
    Loader2
} from 'lucide-react';
import fetchData from './DAL/FetchData';
import { validateSearchTerm } from './lib/validation.js';
import EditRoom from './PopUps/editRoom';
import AddRoom from './PopUps/AddRoom';
import ManageCategories from './PopUps/ManageCategories';
import {supabase} from './supabaseClient'

function ManageRooms({ onGoBack, embedded = false }) {
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [popUpOpen, setPopUpState] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [rooms, setRooms] = useState([]);
    
    // Popup states
    const [addNewRoomState, setAddRoom] = useState(false);
    const [manageCategoriesOpen, setManageCategoriesOpen] = useState(false);

    // State for categories
    const [categories, setCategories] = useState([]);

    
    // Function to refresh rooms from database (bypassing cache)
    const refreshRooms = async () => {
        try {
            const roomsData = await fetchData.getRooms(true);
            if (roomsData) {
                setRooms(roomsData);
            }
        } catch (error) {
            console.error("Error fetching rooms: ", error);
        }
    };

    // Function to refresh categories from database
    const refreshCategories = async () => {
        try {
            const categoriesData = await fetchData.getCategories();
            if (categoriesData) {
                setCategories(categoriesData);
            }
        } catch (error) {
            console.error("Error fetching categories: ", error);
        }
    };

    useEffect(() => {
        let isMounted = true;
        let roomChannel = null;

        async function initRealtimeAndData() {
            setIsLoading(true);
            try {
                // 1. Fetch initial data concurrently
                const [roomsData, categoriesData] = await Promise.all([
                    fetchData.getRooms(),
                    fetchData.getCategories()
                ]);
                
                if (isMounted) {
                    setRooms(roomsData || []);
                    setCategories(categoriesData || []);
                }
            } catch (error) {
                console.error("Error fetching data: ", error);
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }

            // 2. Ensure session token is attached to the Realtime connection for RLS authorization
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (session?.access_token) {
                    await supabase.realtime.setAuth(session.access_token);
                }
            } catch (authErr) {
                console.warn("Realtime setAuth warning: ", authErr);
            }

            if (!isMounted) return;

            // 3. Create a unique channel to avoid reusing closing/stale channels across re-mounts
            const channelId = 'system-rooms-channel';
            roomChannel = supabase.channel(channelId);
            const handleRoomChange = (payload) => {
                if (!isMounted) return;
                fetchData.invalidateRoomCaches();

                if (payload.eventType === 'INSERT') {
                    setRooms(prevRooms => [...prevRooms, payload.new]);
                } 
                else if (payload.eventType === 'UPDATE') {
                    setRooms(prevRooms => prevRooms.map(room => {
                        const roomId = room.RoomID ?? room.id;
                        const payloadId = payload.new.RoomID ?? payload.new.id;
                        return roomId === payloadId ? { ...room, ...payload.new } : room;
                    }));
                } 
                else if (payload.eventType === 'DELETE') {
                    setRooms(prevRooms => prevRooms.filter(room => {
                        const roomId = room.RoomID ?? room.id;
                        const payloadId = payload.old.RoomID ?? payload.old.id;
                        return roomId !== payloadId;
                    }));
                }
            };

            const handleCategoryChange = () => {
                if (isMounted) {
                    fetchData.invalidateCategoryCaches();
                    fetchData.invalidateRoomCaches();
                    refreshRooms();
                    refreshCategories();
                }
            };

            roomChannel
                .on(
                   'postgres_changes',
                    { event: '*', schema: 'public', table: 'Room' },
                    handleRoomChange
                )
                .on(
                   'postgres_changes',
                    { event: '*', schema: 'public', table: 'categories' },
                    handleCategoryChange
                )
                .subscribe((status, err) => {
                    if (err) {
                        console.error('Realtime Room subscription error: ', err);
                    }
                });
        }

        initRealtimeAndData();

        // Cleanup on unmount
        return () => {
            isMounted = false;
            if (roomChannel) {
                supabase.removeChannel(roomChannel);
            }
        };
    }, []);

    const filteredRooms = rooms.filter((room) => {
        const term = searchTerm.toLowerCase();
        return (
            room.RoomName?.toLowerCase().includes(term) ||
            room.Features?.toLowerCase().includes(term)
        );
    });

    return (
        <div className={embedded ? "w-full space-y-5" : "min-h-screen bg-surface-50 p-4 md:p-8 w-full max-w-[100vw] overflow-x-hidden"}>
            <div className={embedded ? "w-full space-y-5" : "max-w-7xl mx-auto w-full space-y-5"}>
                
                {!embedded && onGoBack && (
                    <div className="flex items-center justify-between">
                        <button 
                            onClick={onGoBack}
                            className="group flex items-center gap-2 text-text-500 hover:text-brand-600 text-sm font-semibold transition-colors"
                        >
                            <div className="p-1.5 bg-surface-0 border border-border-200 rounded-lg group-hover:bg-brand-50 group-hover:border-brand-200 transition-colors">
                                <ArrowLeft size={16} />
                            </div>
                            Back to Admin
                        </button>
                    </div>
                )}

                {/* Toolbar */}
                <div className="bg-brand-50/80 p-3.5 rounded-2xl border border-brand-200 flex flex-col md:flex-row gap-3 items-center justify-between w-full">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" size={16} />
                        <input 
                            type="text"
                            placeholder="Search rooms by name or features..."
                            value={searchTerm}
                            maxLength={100}
                            className="w-full pl-9 pr-4 py-2 bg-surface-0 border border-brand-200 hover:border-brand-500 rounded-lg text-sm text-text-900 placeholder:text-text-500 focus:border-brand-500 outline-none transition-all font-medium"
                            onChange={(e) => {
                                const val = validateSearchTerm(e.target.value, 100);
                                if (val.isValid) {
                                    setSearchTerm(val.value);
                                }
                            }}
                            disabled={isLoading}
                        />
                    </div>

                    <div className="flex w-full md:w-auto gap-2.5">
                        <button 
                            onClick={() => setManageCategoriesOpen(true)}
                            disabled={isLoading}
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-surface-0 text-text-700 border border-border-300 rounded-lg text-xs font-semibold hover:bg-surface-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            <Tag size={15} />
                            Categories
                        </button>
                        
                        <button 
                            onClick={() => setAddRoom(true)}
                            disabled={isLoading}
                            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-brand-600 text-white rounded-lg text-xs font-semibold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            <Plus size={16} />
                            Add Room
                        </button>
                    </div>
                </div>

                {/* Rooms Table */}
                <div className="bg-surface-0 rounded-2xl border border-brand-200 overflow-hidden w-full">
                    <div className="w-full max-w-full overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[720px]">
                            <thead>
                                <tr className="bg-brand-50 border-b border-brand-200">
                                    <th className="px-5 py-3.5 text-brand-700 text-[11px] uppercase font-bold tracking-wider">Room Name</th>
                                    <th className="px-5 py-3.5 text-brand-700 text-[11px] uppercase font-bold tracking-wider">Categories</th>
                                    <th className="px-5 py-3.5 text-brand-700 text-[11px] uppercase font-bold tracking-wider">Capacity</th>
                                    <th className="px-5 py-3.5 text-brand-700 text-[11px] uppercase font-bold tracking-wider">Features</th>
                                    <th className="px-5 py-3.5 text-brand-700 text-[11px] uppercase font-bold tracking-wider text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-200">
                                {isLoading ? (
                                    [...Array(5)].map((_, index) => (
                                        <tr key={index} className="animate-pulse">
                                            <td className="px-5 py-4"><div className="h-4 bg-surface-100 rounded-md w-3/4"></div></td>
                                            <td className="px-5 py-4">
                                                <div className="flex gap-2">
                                                    <div className="h-5 bg-surface-100 rounded-md w-16"></div>
                                                    <div className="h-5 bg-surface-100 rounded-md w-20"></div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4"><div className="h-4 bg-surface-100 rounded-md w-12"></div></td>
                                            <td className="px-5 py-4"><div className="h-4 bg-surface-100 rounded-full w-24"></div></td>
                                            <td className="px-5 py-4 flex justify-end"><div className="h-7 bg-surface-100 rounded-lg w-16"></div></td>
                                        </tr>
                                    ))
                                ) : filteredRooms.length > 0 ? (
                                    filteredRooms.map((room) => {
                                        const roomCategories = categories.filter(c => room.category_ids?.includes(c.id));
                                        
                                        return (
                                            <tr key={room.RoomID || room.id} className="hover:bg-surface-50 transition-colors">
                                                <td className="px-5 py-4">
                                                    <span className="block font-semibold text-text-900 text-sm">{room.RoomName}</span>
                                                    {room.Location && (
                                                        <span className="block text-xs text-text-500 mt-0.5">{room.Location}</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    {roomCategories.length > 0 ? (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {roomCategories.map(cat => (
                                                                <span key={cat.id} className="bg-brand-50 text-brand-600 border border-brand-200 px-2 py-0.5 rounded-md text-xs font-medium">
                                                                    {cat.name}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className="text-text-500 text-xs italic">Uncategorized</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="inline-flex items-center gap-1.5 text-text-700 text-sm font-medium">
                                                        <Users size={14} className="text-text-500" />
                                                        <span>{room.Capacity}</span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4">
                                                    {room.Features ? (
                                                        <span className="border border-border-200 text-text-700 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-50 inline-block">
                                                            {room.Features}
                                                        </span>
                                                    ) : (
                                                        <span className="text-text-500 text-xs">—</span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex justify-end">
                                                        <button 
                                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-0 border border-border-200 text-text-700 rounded-lg font-semibold text-xs hover:bg-brand-600 hover:text-white hover:border-brand-600 transition-all"
                                                            onClick={() => {
                                                                setSelectedRoom(room);
                                                                setPopUpState(true);
                                                            }}
                                                        >
                                                            <Edit2 size={13} />
                                                            Edit
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-16 text-center text-text-500 text-sm">
                                            <div className="flex flex-col items-center justify-center gap-2.5">
                                                <div className="p-3 bg-surface-100 rounded-xl">
                                                    <Search size={20} className="text-text-500" />
                                                </div>
                                                <p className="font-medium text-text-700">No rooms found matching your search.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modals */}
            <ManageCategories 
                isOpen={manageCategoriesOpen}
                onClose={() => setManageCategoriesOpen(false)}
                onCategoriesUpdated={(updatedCats) => {
                    setCategories(updatedCats);
                    refreshRooms();
                }}
            />

            {popUpOpen && selectedRoom && (
                <EditRoom 
                    key={selectedRoom.RoomID || selectedRoom.id}
                    room={selectedRoom} 
                    isOpen={popUpOpen} 
                    onClose={() => {
                        setPopUpState(false);
                        setSelectedRoom(null);
                    }} 
                    onSave={async(id, updatedData) => {
                        const res = await fetchData.UpdateRooms(
                            id,
                            updatedData.name, 
                            updatedData.location, 
                            updatedData.capacity, 
                            updatedData.features,
                            updatedData.category_ids
                        );
                        if (!res || !res.success) {
                            return res || { success: false, error: 'Failed to update room.' };
                        }
                        
                        // Close popup
                        setPopUpState(false);
                        setSelectedRoom(null);

                        // 1. Optimistically update local state immediately so changes reflect on the page instantly
                        setRooms(prev => prev.map(r => {
                            const rId = r.RoomID ?? r.room_id ?? r.id;
                            if (String(rId) === String(id)) {
                                return {
                                    ...r,
                                    RoomName: updatedData.name,
                                    Location: updatedData.location,
                                    Capacity: parseInt(updatedData.capacity, 10),
                                    Features: updatedData.features,
                                    category_ids: updatedData.category_ids
                                };
                            }
                            return r;
                        }));

                        // 2. Fetch fresh rooms from database to ensure full consistency
                        await refreshRooms();
                        return { success: true };
                    }}
                    onDelete={async(roomID) => {
                        const res = await fetchData.deleteRoom(roomID);
                        if (!res || !res.success) {
                            return res || { success: false, error: 'Failed to delete room.' };
                        }
                        
                        // Close popup
                        setPopUpState(false);
                        setSelectedRoom(null);

                        // Optimistically remove from state immediately
                        setRooms(prev => prev.filter(r => String(r.RoomID ?? r.room_id ?? r.id) !== String(roomID)));

                        // Fetch fresh rooms from database
                        await refreshRooms();
                        return { success: true };
                    }}
                />
            )}

            <AddRoom 
                isOpen={addNewRoomState} 
                onClose={() => setAddRoom(false)} 
                onAdd={async(title, location, capacity, features, categoryIds) => {
                    const res = await fetchData.AddNewRoom(title, location, capacity, features, categoryIds);
                    if (!res || !res.success) {
                        return res || { success: false, error: 'Failed to add room.' };
                    }
                    
                    setAddRoom(false);
                    await refreshRooms();
                    return { success: true };
                }}
            />
        </div>
    );
}

export default ManageRooms;