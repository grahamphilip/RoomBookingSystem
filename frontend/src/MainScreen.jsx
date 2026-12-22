import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, Calendar, Clock, RefreshCw, Mail, LogOut,
    ChevronLeft, ChevronRight, Users, Building2, X, Plus
} from 'lucide-react';
import AdminPage from './Admin.jsx';
import fetchData from './DAL/FetchData.js';
import timeCalcs from './calculations/TimeCalcs.js';
import PopUp from './PopUps/BookRoom.jsx';
import ErrorPopUp from './PopUps/ErrorPopUp.jsx';
import ProfilePage from './profile.jsx';
import AppShell from './components/layout/AppShell.jsx';
import { supabase } from './supabaseClient';
import { getUserColour } from './colourUtils';
import { validateSearchTerm, validateDate } from './lib/validation.js';

function shiftDate(dateStr, days) {
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
}

function Menu(props) {
    const [rooms, setRooms] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedRoomForWeek, setSelectedRoomForWeek] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [bookings, setBookings] = useState([]);
    const [showError, setShowError] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const [dragState, setDragState] = useState({
        isDragging: false,
        colKey: null,
        startIdx: -1,
        currentIdx: -1,
        item: null
    });

    const weekDays = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(props.viewDate);
        const dayOfWeek = d.getDay();
        const diffToMonday = (dayOfWeek === 0) ? 6 : dayOfWeek - 1;
        d.setDate(d.getDate() - diffToMonday + i);
        return d.toISOString().split('T')[0];
    });

    // 1. Load Initial Rooms & Categories in parallel
    useEffect(() => {
        let isMounted = true;
        async function getRoomsToDisplay() {
            const [roomsData, catData] = await Promise.all([
                fetchData.getRooms(),
                fetchData.getCategories()
            ]);
            if (!isMounted) return;
            setRooms(roomsData || []);
            if (roomsData && roomsData.length > 0 && !selectedRoomForWeek) {
                setSelectedRoomForWeek(roomsData[0].RoomID);
            }
            if (roomsData === null) {
                handleErrorMessage('Your account setup is not complete. Contact your admin');
            }
            if (catData) setCategories(catData);
        }
        getRoomsToDisplay();
        return () => { isMounted = false; };
    }, []);

    const [popupConfig, setPopupConfig] = useState({
        isOpen: false,
        type: 'success',
        title: '',
        message: '',
        roomID: 0,
        bookingDate: '',
        timeDuration: ''
    });

    const handleErrorMessage = (msg) => {
        setErrorMessage(msg);
        setShowError(true);
    };

    // 2. Load Bookings (Initial Fetch)
    const loadData = async (showLoadingScreen = true, forceRefresh = false) => {
        const activeRoomID = selectedRoomForWeek || (rooms.length > 0 ? rooms[0].RoomID : null);
        if (!activeRoomID && props.viewType === 'week') {
            if (showLoadingScreen) setIsLoading(false);
            return;
        }

        if (showLoadingScreen) {
            setIsLoading(true);
        }

        try {
            let data = [];
            if (props.viewType === 'week') {
                const startDate = new Date(weekDays[0]);
                const endDate = new Date(weekDays[6]);
                data = await fetchData.fetchBookingsWeek(
                    activeRoomID,
                    startDate.toISOString().split('T')[0],
                    endDate.toISOString().split('T')[0],
                    forceRefresh
                );
            } else {
                data = await fetchData.fetchBookings(props.viewDate, forceRefresh);
            }
            setBookings([...(data || [])]);
        } catch (error) {
            console.error("Failed to load bookings", error);
        } finally {
            if (showLoadingScreen) {
                setIsLoading(false);
            }
        }
    };

    useEffect(() => {
        if (props.viewType === 'day' || rooms.length > 0) {
            loadData(true);
        }
    }, [props.viewDate, props.viewType, selectedRoomForWeek, rooms]);

    useEffect(() => {
        if (!rooms || rooms.length === 0) return;
        const orgRoomIds = rooms.map(r => r.RoomID).join(', ');

        const bookingSubscription = supabase
            .channel('public-Booking-changes')
            .on(
               'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'Booking',
                    filter: `RoomID=in.(${orgRoomIds})`
                },
                async (payload) => {
                    fetchData.invalidateBookingCaches();

                    if (payload.eventType === 'INSERT') {
                        const newBooking = payload.new;
                        const userData = await fetchData.getUserPublicInfo(newBooking.UserID);
                        newBooking.User = userData || { Firstname: 'Unknown', Surname: 'User' };
                        setBookings(prev => {
                            if (prev.some(b => b.BookingID === newBooking.BookingID)) {
                                return prev.map(b => b.BookingID === newBooking.BookingID ? { ...b, ...newBooking } : b);
                            }
                            return [...prev, newBooking];
                        });
                    }

                    if (payload.eventType === 'DELETE') {
                        setBookings(prev => prev.filter(b => b.BookingID !== payload.old.BookingID));
                    }

                    if (payload.eventType === 'UPDATE') {
                        setBookings(prev => prev.map(b =>
                            b.BookingID === payload.new.BookingID ? { ...b, ...payload.new } : b
                        ));
                    }
                }
            )
            .subscribe();

        return () => supabase.removeChannel(bookingSubscription);
    }, [rooms]);

    // 4. Drag & Drop Handlers
    useEffect(() => {
        const handleGlobalMouseUp = () => {
            if (dragState.isDragging) {
                openDragBooking();
            }
        };
        window.addEventListener('mouseup', handleGlobalMouseUp);
        return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
    }, [dragState]);

    const handleMouseDown = (colKey, item, idx) => {
        setDragState({
            isDragging: true,
            colKey,
            startIdx: idx,
            currentIdx: idx,
            item
        });
    };

    const handleMouseEnter = (colKey, idx) => {
        if (dragState.isDragging && dragState.colKey === colKey) {
            setDragState(prev => ({ ...prev, currentIdx: idx }));
        }
    };

    const openDragBooking = () => {
        if (!dragState.isDragging || dragState.startIdx === -1) return;

        const minIdx = Math.min(dragState.startIdx, dragState.currentIdx);
        const maxIdx = Math.max(dragState.startIdx, dragState.currentIdx);

        const startTime = props.timePeriods[minIdx].substring(0, 5);

        let endTime = "";
        if (maxIdx + 1 < props.timePeriods.length) {
            endTime = props.timePeriods[maxIdx + 1].substring(0, 5);
        } else {
            const [h, m] = props.timePeriods[maxIdx].substring(0, 5).split(': ').map(Number);
            endTime = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        }

        const isDay = props.viewType === 'day';
        const currentRoomID = isDay ? dragState.item.RoomID : selectedRoomForWeek;
        const exactColumnDate = isDay ? props.viewDate : dragState.item;

        setPopupConfig({
            isOpen: true,
            type: 'success',
            title: 'New Booking',
            message: `Booking for ${exactColumnDate}`,
            roomID: currentRoomID,
            bookingDate: exactColumnDate,
            timeDuration: `${startTime} - ${endTime}`
        });

        setDragState({ isDragging: false, colKey: null, startIdx: -1, currentIdx: -1, item: null });
    };

    // 5. Filter Logic
    const filteredRooms = rooms.filter(room => {
        const matchesSearch = room.RoomName?.toLowerCase().includes(props.roomFilter.toLowerCase());
        const matchesCategory = props.categoryFilter === 'All' || (room.category_ids && room.category_ids.includes(props.categoryFilter));
        const matchesCapacity = props.capacityFilter === '' || (room.Capacity && room.Capacity >= parseInt(props.capacityFilter));
        return matchesSearch && matchesCategory && matchesCapacity;
    });

    const hasActiveFilters = props.roomFilter !== '' || props.categoryFilter !== 'All' || props.capacityFilter !== '';
    const todayStr = new Date().toISOString().split('T')[0];

    const formattedHeaderDate = props.viewType === 'day'
        ? new Date(props.viewDate + 'T12:00:00').toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
        : `${new Date(weekDays[0] + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${new Date(weekDays[6] + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;

    const bookingMap = {};

    (bookings || []).forEach(b => {
        const dbDate = new Date(b.BookingDate).toISOString().split('T')[0];
        const startStr = b.BookingStartTime ? b.BookingStartTime.substring(0, 5) : null;
        const endStr = b.BookingEndTime ? b.BookingEndTime.substring(0, 5) : null;

        if (startStr && endStr) {
            let isInsideBooking = false;

            props.timePeriods.forEach((period) => {
                const currentPeriod = period.substring(0, 5);

                if (currentPeriod === startStr) isInsideBooking = true;
                if (currentPeriod === endStr) isInsideBooking = false;

                if (isInsideBooking) {
                    const key = `${String(b.RoomID)}-${dbDate}-${currentPeriod}`;
                    bookingMap[key] = b;
                }
            });
        } else if (startStr) {
            const key = `${String(b.RoomID)}-${dbDate}-${startStr}`;
            bookingMap[key] = b;
        }
    });

    return (
        <div className="flex-1 flex flex-col select-none w-full">
            {/* Page Header & Controls */}
            <div className="max-w-[1800px] mx-auto w-full px-3 sm:px-5 lg:px-6 pt-5 pb-3 space-y-3">
                <div className="bg-brand-600 rounded-2xl p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Room Schedule</h1>
                        <p className="text-sm text-brand-200 mt-0.5">
                            <span className="font-semibold text-white">{formattedHeaderDate}</span>
                        </p>
                    </div>

                    {/* Date Navigator + View Switcher */}
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center bg-brand-700/70 border border-white/15 rounded-lg overflow-hidden">
                            <button
                                onClick={() => props.setViewDate(shiftDate(props.viewDate, props.viewType === 'week' ? -7 : -1))}
                                className="p-2 text-brand-200 hover:text-white hover:bg-white/10 transition-colors border-r border-white/15"
                                aria-label="Previous"
                                title={props.viewType === 'week' ? 'Previous week' : 'Previous day'}
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button
                                onClick={() => props.setViewDate(todayStr)}
                                className="px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors border-r border-white/15"
                            >
                                Today
                            </button>
                            <button
                                onClick={() => props.setViewDate(shiftDate(props.viewDate, props.viewType === 'week' ? 7 : 1))}
                                className="p-2 text-brand-200 hover:text-white hover:bg-white/10 transition-colors"
                                aria-label="Next"
                                title={props.viewType === 'week' ? 'Next week' : 'Next day'}
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>

                        <div className="relative">
                            <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-600 pointer-events-none" />
                            <input
                                type="date"
                                value={props.viewDate}
                                onChange={(e) => {
                                    const val = validateDate(e.target.value, 'View date');
                                    if (val.isValid) {
                                        props.setViewDate(e.target.value);
                                    }
                                }}
                                className="bg-surface-0 border border-white/20 rounded-lg pl-9 pr-3 py-1.5 text-xs font-semibold text-text-900 outline-none min-w-[176px] transition-all"
                            />
                        </div>

                        {/* Day / Week Segmented Control */}
                        <div className="inline-flex bg-brand-700/70 p-0.5 rounded-lg border border-white/15">
                            <button
                                onClick={() => props.setViewType('day')}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                    props.viewType === 'day'
                                        ? 'bg-surface-0 text-brand-700'
                                        : 'text-brand-200 hover:text-white'
                                }`}
                            >
                                Day
                            </button>
                            <button
                                onClick={() => props.setViewType('week')}
                                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                                    props.viewType === 'week'
                                        ? 'bg-surface-0 text-brand-700'
                                        : 'text-brand-200 hover:text-white'
                                }`}
                            >
                                Week
                            </button>
                        </div>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="bg-brand-50/80 p-3 rounded-xl border border-brand-200 flex flex-wrap items-center gap-2.5">
                    {props.viewType === 'day' ? (
                        <>
                            <div className="relative flex-1 min-w-[180px]">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
                                <input
                                    type="text"
                                    value={props.roomFilter}
                                    maxLength={100}
                                    onChange={(e) => {
                                        const val = validateSearchTerm(e.target.value, 100);
                                        if (val.isValid) {
                                            props.setRoomFilter(val.value);
                                        }
                                    }}
                                    className="w-full pl-9 pr-3 py-2 bg-surface-0 border border-brand-200 hover:border-brand-500 rounded-lg outline-none text-xs font-medium text-text-900 placeholder:text-text-500 focus:border-brand-500 transition-all"
                                    placeholder="Search rooms by name..."
                                />
                            </div>

                            <select
                                value={props.categoryFilter}
                                onChange={(e) => props.setCategoryFilter(e.target.value)}
                                className="bg-surface-0 border border-brand-200 hover:border-brand-500 rounded-lg px-3 py-2 text-xs font-semibold text-text-700 outline-none focus:border-brand-500 cursor-pointer transition-all"
                            >
                                <option value="All">All Categories</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>

                            <select
                                value={props.capacityFilter}
                                onChange={(e) => props.setCapacityFilter(e.target.value)}
                                className="bg-surface-0 border border-brand-200 hover:border-brand-500 rounded-lg px-3 py-2 text-xs font-semibold text-text-700 outline-none focus:border-brand-500 cursor-pointer transition-all"
                            >
                                <option value="">Any Capacity</option>
                                <option value="20">20+ Seats</option>
                                <option value="30">30+ Seats</option>
                                <option value="50">50+ Seats</option>
                                <option value="100">100+ Seats</option>
                            </select>

                            {hasActiveFilters && (
                                <button
                                    onClick={() => {
                                        props.setRoomFilter('');
                                        props.setCategoryFilter('All');
                                        props.setCapacityFilter('');
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-brand-700 hover:bg-brand-200/40 transition-colors"
                                >
                                    <X size={13} />
                                    Reset
                                </button>
                            )}

                            <span className="ml-auto text-xs font-semibold text-brand-700 bg-surface-0 border border-brand-200 px-2.5 py-1 rounded-md hidden sm:inline">
                                {filteredRooms.length} {filteredRooms.length === 1 ? 'room' : 'rooms'}
                            </span>
                        </>
                    ) : (
                        <div className="flex items-center gap-3 w-full">
                            <span className="text-xs font-semibold text-brand-700 uppercase tracking-wider shrink-0">
                                Viewing Room:
                            </span>
                            <select
                                value={selectedRoomForWeek || ""}
                                onChange={(e) => setSelectedRoomForWeek(parseInt(e.target.value))}
                                className="bg-surface-0 border border-brand-500 text-brand-700 rounded-lg px-3.5 py-2 text-xs font-bold outline-none cursor-pointer min-w-[200px]"
                            >
                                {rooms.map(r => (
                                    <option key={r.RoomID} value={r.RoomID}>
                                        {r.RoomName} ({r.Capacity} seats)
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
            </div>

            {/* Schedule Matrix */}
            <div className="max-w-[1800px] mx-auto w-full px-3 sm:px-5 lg:px-6 pb-6 flex-1 flex flex-col">
                {isLoading ? (
                    <div className="bg-surface-0 rounded-2xl border border-border-200 flex flex-col items-center justify-center py-32 w-full">
                        <div className="animate-spin rounded-full h-9 w-9 border-2 border-border-200 border-t-brand-600 mb-3"></div>
                        <p className="text-sm text-text-500 font-medium">Loading schedule...</p>
                    </div>
                ) : (props.viewType === 'day' && filteredRooms.length === 0) ? (
                    <div className="bg-surface-0 rounded-2xl border border-border-200 flex flex-col items-center justify-center py-24 text-center px-6">
                        <div className="w-12 h-12 rounded-xl bg-surface-100 text-text-500 flex items-center justify-center mb-3">
                            <Search size={22} />
                        </div>
                        <h3 className="text-base font-bold text-text-900">No rooms match your filters</h3>
                        <p className="text-xs text-text-500 mt-1 max-w-sm">
                            Try adjusting your search query, category, or minimum seat capacity.
                        </p>
                    </div>
                ) : (() => {
                    const activeColumns = props.viewType === 'day' ? filteredRooms : weekDays;
                    const isDay = props.viewType === 'day';

                    return (
                        <div className="bg-surface-0 rounded-2xl border border-border-200 overflow-hidden w-full flex-1 flex flex-col">
                            <div className="w-full overflow-auto max-h-[calc(100vh-16rem)] min-h-[340px]">
                                <div
                                    className="grid w-full"
                                    style={{
                                        gridTemplateColumns: `clamp(3.75rem, 7.5vw, 5.5rem) repeat(${activeColumns.length}, minmax(clamp(112px, 24vw, 155px), 1fr))`
                                    }}
                                >
                                    {/* Sticky Top-Left Corner */}
                                    <div className="sticky top-0 left-0 z-30 h-12 sm:h-14 border-b border-r border-border-200 flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-bold text-text-500 uppercase tracking-wider bg-surface-100">
                                        <Clock size={12} className="hidden sm:inline shrink-0" />
                                        <span>Time</span>
                                    </div>

                                    {/* Sticky Column Headers */}
                                    {activeColumns.map((item, colIdx) => {
                                        const isTodayCol = !isDay && item === todayStr;
                                        return (
                                            <div
                                                key={`header-${colIdx}`}
                                                className={`sticky top-0 z-20 h-12 sm:h-14 border-b border-r border-border-200 last:border-r-0 flex flex-col items-center justify-center px-2 ${
                                                    isTodayCol ? 'bg-brand-600 text-white' : 'bg-surface-100'
                                                }`}
                                            >
                                                <span className={`text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full ${
                                                    isTodayCol ? 'text-white' : 'text-text-900'
                                                }`}>
                                                    {isDay
                                                        ? item.RoomName
                                                        : new Date(item + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                                                </span>
                                                {isDay && (
                                                    <span className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] text-text-500 font-semibold mt-0.5">
                                                        <Users size={10} />
                                                        {item.Capacity} seats
                                                    </span>
                                                )}
                                                {isTodayCol && (
                                                    <span className="text-[9px] font-bold uppercase tracking-wider text-brand-200 mt-0.5">
                                                        Today
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}

                                    {/* Time Rows */}
                                    {props.timePeriods.map((range, rowIdx) => {
                                        const formattedRange = range.substring(0, 5);
                                        const isLastRow = rowIdx === props.timePeriods.length - 1;

                                        return (
                                            <React.Fragment key={`row-${rowIdx}`}>
                                                {/* Sticky Left Time Cell */}
                                                <div
                                                    className={`sticky left-0 z-10 h-[clamp(3.5rem,7.2vh,5rem)] border-r border-border-200 ${
                                                        isLastRow ? '' : 'border-b border-border-200'
                                                    } flex items-center justify-center px-1 text-[10px] sm:text-[11px] font-semibold text-text-500 tabular-nums bg-surface-50`}
                                                >
                                                    <span className="truncate">{range}</span>
                                                </div>

                                                {/* Slot Cells for Each Column */}
                                                {activeColumns.map((item, colIdx) => {
                                                    const currentRoomID = isDay ? item.RoomID : selectedRoomForWeek;
                                                    const exactColumnDate = isDay ? props.viewDate : item;
                                                    const columnKey = `${currentRoomID}-${exactColumnDate}`;
                                                    const currentBooking = bookingMap[`${String(currentRoomID)}-${exactColumnDate}-${String(formattedRange)}`];

                                                    const isSelected = dragState.isDragging &&
                                                        dragState.colKey === columnKey &&
                                                        rowIdx >= Math.min(dragState.startIdx, dragState.currentIdx) &&
                                                        rowIdx <= Math.max(dragState.startIdx, dragState.currentIdx);

                                                    const userColorClass = currentBooking ? getUserColour(currentBooking.UserID) : '';

                                                    return (
                                                        <div
                                                            key={`cell-${rowIdx}-${colIdx}`}
                                                            className={`group h-[clamp(3.5rem,7.2vh,5rem)] border-r border-border-200 last:border-r-0 ${
                                                                isLastRow ? '' : 'border-b border-border-200'
                                                            } p-1 sm:p-1.5 flex items-center justify-center transition-colors min-w-0 ${
                                                                isSelected
                                                                    ? 'bg-brand-700 border-brand-700 text-white'
                                                                    : currentBooking
                                                                        ? 'bg-surface-0'
                                                                        : 'bg-surface-0 hover:bg-brand-50 cursor-pointer'
                                                            }`}
                                                            onMouseDown={(e) => {
                                                                if (!currentBooking) {
                                                                    e.preventDefault();
                                                                    handleMouseDown(columnKey, item, rowIdx);
                                                                }
                                                            }}
                                                            onMouseEnter={() => {
                                                                if (!currentBooking) handleMouseEnter(columnKey, rowIdx);
                                                            }}
                                                        >
                                                            {currentBooking ? (
                                                                <div className={`w-full h-full rounded-lg px-2 py-1 sm:px-2.5 sm:py-1.5 border flex flex-col justify-center overflow-hidden cursor-default ${userColorClass}`}>
                                                                    <span className="text-[10px] sm:text-[11px] font-bold truncate leading-tight">
                                                                        {currentBooking.Title}
                                                                    </span>
                                                                    <span className="text-[10px] sm:text-[11px] opacity-80 font-medium truncate mt-0.5">
                                                                        {currentBooking.User?.Firstname} {currentBooking.User?.Surname}
                                                                    </span>
                                                                </div>
                                                            ) : isSelected ? (
                                                                <span className="text-[10px] sm:text-[11px] font-semibold text-white tracking-tight text-center">
                                                                    Release to Book
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-medium text-brand-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <Plus size={12} />
                                                                    Book
                                                                </span>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </React.Fragment>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    );
                })()}
            </div>

            <PopUp
                isOpen={popupConfig.isOpen}
                type={popupConfig.type}
                title={popupConfig.title}
                message={popupConfig.message}
                roomID={popupConfig.roomID}
                timeDuration={popupConfig.timeDuration}
                bookingDate={popupConfig.bookingDate}
                onClose={async (returnedError, isSuccess) => {
                    setPopupConfig(prev => ({ ...prev, isOpen: false }));
                    if (returnedError && typeof returnedError === 'string') {
                        handleErrorMessage(returnedError);
                        await loadData(false, true);
                    } else if (isSuccess) {
                        await loadData(false, true);
                    }
                }}
            />
            <ErrorPopUp
                message={errorMessage}
                isOpen={showError}
                onClose={() => setShowError(false)}
            />
        </div>
    );
}

function PendingApprovalScreen({ userProfile, onRefresh, onLogout }) {
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [statusToast, setStatusToast] = useState('');

    const handleCheckStatus = async () => {
        setIsRefreshing(true);
        setStatusToast('');
        await onRefresh();
        setIsRefreshing(false);
        setStatusToast('Your account is still pending approval by an administrator.');
        setTimeout(() => setStatusToast(''), 4500);
    };

    return (
        <div className="min-h-screen bg-surface-50 flex items-center justify-center p-6 font-sans select-none">
            <div className="w-full max-w-md bg-surface-0 rounded-2xl p-8 border border-border-200 text-center animate-slide-up">
                <div className="w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center mx-auto mb-5">
                    <Building2 size={24} />
                </div>

                <div className="inline-flex items-center px-3 py-1 bg-warning-bg text-warning-text border border-warning-border rounded-full text-[11px] font-semibold uppercase tracking-wider mb-4">
                    Pending Verification
                </div>

                <h1 className="text-2xl font-bold text-text-900 tracking-tight mb-2">
                    Welcome, {userProfile?.Firstname || 'User'}
                </h1>

                <p className="text-text-500 text-sm leading-relaxed mb-6">
                    Your account has been created. An administrator must approve your access before you can view and book rooms.
                </p>

                {userProfile?.UserEmail && (
                    <div className="bg-surface-50 border border-border-200 rounded-xl p-3.5 mb-6 flex items-center gap-3 text-left">
                        <div className="w-9 h-9 rounded-lg bg-surface-0 border border-border-200 flex items-center justify-center text-text-500 shrink-0">
                            <Mail size={16} />
                        </div>
                        <div className="truncate">
                            <p className="text-[10px] font-semibold text-text-500 uppercase tracking-wider">Registered Email</p>
                            <p className="text-xs font-semibold text-text-900 truncate">{userProfile.UserEmail}</p>
                        </div>
                    </div>
                )}

                {statusToast && (
                    <div className="mb-4 p-3 bg-warning-bg border border-warning-border rounded-xl text-warning-text text-xs font-semibold">
                        {statusToast}
                    </div>
                )}

                <div className="space-y-2.5">
                    <button
                        onClick={handleCheckStatus}
                        disabled={isRefreshing}
                        className="w-full py-2.5 px-4 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                        {isRefreshing ? 'Checking Status...' : 'Check Approval Status'}
                    </button>

                    <button
                        onClick={onLogout}
                        className="w-full py-2.5 px-4 bg-surface-0 hover:bg-surface-100 text-text-700 border border-border-300 text-sm font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}

function MainScreen() {
    const [isLoading, setIsLoading] = useState(true);
    const [isAccessDenied, setIsAccessDenied] = useState(false);

    const [roomFilter, setRoomFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [capacityFilter, setCapacityFilter] = useState('');

    const [viewDate, setViewDate] = useState(new Date().toISOString().split('T')[0]);
    const [viewType, setViewType] = useState('day');
    const [activePage, setActivePage] = useState('menu');
    const [timePeriods, setTimePeriods] = useState([]);
    const [userProfile, setUserProfile] = useState(null);
    const [userRole, setUserRole] = useState('');
    const [userConfirmed, setUserConfirmed] = useState(false);
    const [showError, setShowError] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const navigate = useNavigate();

    const checkApprovalStatus = async () => {
        try {
            const { data } = await supabase.rpc('get_my_profile');
            const profile = data && data.length > 0 ? data[0] : null;
            if (profile) {
                setUserProfile(profile);
                setUserRole(profile.Role ? profile.Role.toUpperCase() : 'STANDARD');
                setUserConfirmed(Boolean(profile.Confirmed));
            }
        } catch (e) {
            console.error("Status refresh error: ", e);
        }
    };

    useEffect(() => {
        async function loadInitialData() {
            try {
                const { data: { session }, error: authError } = await supabase.auth.getSession();

                if (authError || !session?.user) {
                    navigate('/login');
                    return;
                }

                const [profileRes, times] = await Promise.all([
                    supabase.rpc('get_my_profile'),
                    timeCalcs.getTimeHeaders()
                ]);

                const { data, error: profileError } = profileRes;
                const profile = data && data.length > 0 ? data[0] : null;

                if (profileError || !profile || !profile.Firstname) {
                    setErrorMessage("You do not have access. Your account isn't set up correctly. Please use your official invite link.");
                    setShowError(true);
                    setIsAccessDenied(true);
                    setIsLoading(false);
                    return;
                }

                setUserProfile(profile);
                setUserRole(profile.Role ? profile.Role.toUpperCase() : 'STANDARD');
                setUserConfirmed(Boolean(profile.Confirmed));
                setTimePeriods(times);
            } catch (error) {
                console.error("Initialization error: ", error);
                navigate('/login');
            } finally {
                if (!isAccessDenied) {
                    setIsLoading(false);
                }
            }
        }

        loadInitialData();
    }, [navigate, isAccessDenied]);

    const handleLogout = async () => {
        fetchData.clearAllCaches();
        await supabase.auth.signOut();
        navigate('/login');
    };

    const handleNavigation = (target) => {
        if (!userConfirmed) {
            setErrorMessage('Your account has not been verified. Please contact your IT admin.');
            setShowError(true);
            return;
        }

        if (target === 'admin' && userRole !== 'ADMIN') {
            setErrorMessage("Security: You do not have permission to access the admin page.");
            setShowError(true);
            return;
        }

        setActivePage(target);
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex flex-col items-center justify-center">
                <div className="animate-spin rounded-full h-9 w-9 border-2 border-border-200 border-t-brand-600 mb-3"></div>
                <p className="text-text-500 font-medium text-sm">Loading workspace...</p>
            </div>
        );
    }

    if (isAccessDenied) {
        return (
            <div className="min-h-screen bg-surface-50 flex flex-col items-center justify-center">
                <ErrorPopUp
                    message={errorMessage}
                    isOpen={showError}
                    onClose={() => {
                        setShowError(false);
                        handleLogout();
                    }}
                />
            </div>
        );
    }

    if (!userConfirmed) {
        return (
            <PendingApprovalScreen
                userProfile={userProfile}
                onRefresh={checkApprovalStatus}
                onLogout={handleLogout}
            />
        );
    }

    return (
        <AppShell
            activePage={activePage}
            userProfile={userProfile}
            userRole={userRole}
            onNavigate={handleNavigation}
            onLogout={handleLogout}
        >
            {activePage === 'admin' && userRole === 'ADMIN' ? (
                <AdminPage onGoBack={() => setActivePage('menu')} />
            ) : activePage === 'profile' ? (
                <ProfilePage userProfile={userProfile} onGoBack={() => setActivePage('menu')} />
            ) : (
                <Menu
                    roomFilter={roomFilter}
                    setRoomFilter={setRoomFilter}
                    categoryFilter={categoryFilter}
                    setCategoryFilter={setCategoryFilter}
                    capacityFilter={capacityFilter}
                    setCapacityFilter={setCapacityFilter}
                    viewDate={viewDate}
                    setViewDate={setViewDate}
                    viewType={viewType}
                    setViewType={setViewType}
                    timePeriods={timePeriods}
                />
            )}

            <ErrorPopUp
                message={errorMessage}
                isOpen={showError}
                onClose={() => setShowError(false)}
            />
        </AppShell>
    );
}

export default MainScreen;
