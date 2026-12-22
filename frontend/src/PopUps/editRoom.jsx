import React, { useState, useEffect } from 'react';
import { X, Save, Users, Info, Trash2, MapPin, DoorOpen, List, Tag } from 'lucide-react';
import fetchData from '../DAL/FetchData'; 
import ErrorPopup from './ErrorPopUp';
import {
    validateRoomName,
    validateRoomLocation,
    validateRoomCapacity,
    validateRoomFeatures,
    validateId,
    validateUuid
} from '../lib/validation';

function getRoomFormData(r) {
    return {
        id: r?.RoomID ?? r?.room_id ?? r?.id,
        name: r?.RoomName ?? r?.room_name ?? r?.name ?? "",
        location: r?.Location ?? r?.location ?? "",
        capacity: r?.Capacity ?? r?.capacity ?? 0,
        features: r?.Features ?? r?.features ?? "",
        category_ids: Array.isArray(r?.category_ids)
            ? [...r.category_ids]
            : Array.isArray(r?.categoryIds)
            ? [...r.categoryIds]
            : []
    };
}

function EditRooms({ room, isOpen, onClose, onSave, onDelete }) {
    const [categories, setCategories] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');
    const [isErrorOpen, setIsErrorOpen] = useState(false);
    const [formData, setFormData] = useState(() => getRoomFormData(room));
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Sync formData whenever room or isOpen changes
    useEffect(() => {
        if (room && isOpen) {
            setFormData(getRoomFormData(room));
            setIsConfirmingDelete(false);
            setErrorMessage('');
            setIsErrorOpen(false);
            setIsSaving(false);
            setIsDeleting(false);
        }
    }, [room, isOpen]);

    // Use FetchDAL to securely get categories
    useEffect(() => {
        let isMounted = true;
        if (isOpen) {
            fetchData.getCategories().then(data => {
                if (isMounted && data) setCategories(data);
            });
        }
        return () => { isMounted = false; };
    }, [isOpen]);

    const handleClose = () => {
        if (isSaving || isDeleting) return;
        setIsConfirmingDelete(false);
        setErrorMessage('');
        setIsErrorOpen(false);
        onClose();
    };

    if (!isOpen) return null;

    const toggleCategory = (categoryId) => {
        setFormData(prev => {
            const currentIds = prev.category_ids || [];
            const exists = currentIds.some(id => String(id) === String(categoryId));
            if (exists) {
                return { ...prev, category_ids: currentIds.filter(id => String(id) !== String(categoryId)) };
            } else {
                return { ...prev, category_ids: [...currentIds, categoryId] };
            }
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end overflow-hidden bg-text-900/40">
            <div className="absolute inset-0" onClick={handleClose} />
            <div className="relative w-full max-w-md bg-surface-0 h-full flex flex-col animate-in slide-in-from-right duration-300">
                
                <div className="px-6 py-5 border-b border-brand-700 bg-brand-600 text-white">
                    <div className="flex items-start justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-white tracking-tight">Edit Room</h2>
                        </div>
                        <button 
                            onClick={handleClose} 
                            className="rounded-lg p-1.5 text-brand-200 hover:text-white hover:bg-white/15 transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-surface-50">
                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-text-700 flex items-center gap-2">
                            <DoorOpen size={16} className="text-text-500" /> Room Name
                        </label>
                        <input
                            type="text"
                            maxLength={100}
                            value={formData.name}
                            onChange={(e) => setFormData({...formData, name: e.target.value})}
                            className="w-full rounded-xl border border-border-200 bg-surface-0 p-3 text-text-900 focus:border-brand-500 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-text-700 flex items-center gap-2">
                            <MapPin size={16} className="text-text-500" /> Location
                        </label>
                        <input
                            type="text"
                            maxLength={100}
                            value={formData.location}
                            onChange={(e) => setFormData({...formData, location: e.target.value})}
                            className="w-full rounded-xl border border-border-200 bg-surface-0 p-3 text-text-900 focus:border-brand-500 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-3">
                        <label className="text-xs font-black uppercase tracking-widest text-text-500 flex items-center gap-2">
                            <Tag size={14} /> Room Categories
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {categories.length === 0 ? (
                                <span className="text-sm text-text-500 italic bg-surface-0 p-3 rounded-lg border border-border-200 w-full">
                                    No categories available. Please add some in the Admin panel first.
                                </span>
                            ) : (
                                categories.map(cat => {
                                    const isSelected = (formData.category_ids || []).some(id => String(id) === String(cat.id));
                                    return (
                                        <button
                                            key={cat.id}
                                            type="button" 
                                            onClick={(e) => {
                                                e.preventDefault();
                                                toggleCategory(cat.id);
                                            }}
                                            className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all ${
                                                isSelected 
                                                ? 'bg-brand-50 border-brand-500 text-brand-600' 
                                                : 'bg-surface-0 border-border-200 text-text-500 hover:border-border-300'
                                            }`}
                                        >
                                            {cat.name}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-text-700 flex items-center gap-2">
                            <Users size={16} className="text-text-500" /> Room Capacity (1-1000)
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="1000"
                            step="1"
                            value={formData.capacity}
                            onChange={(e) => setFormData({...formData, capacity: e.target.value})}
                            className="w-full rounded-xl border border-border-200 bg-surface-0 p-3 text-text-900 focus:border-brand-500 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-sm font-bold text-text-700 flex items-center gap-2">
                            <List size={16} className="text-text-500" /> Room Features
                        </label>
                        <textarea
                            value={formData.features}
                            maxLength={500}
                            onChange={(e) => setFormData({...formData, features: e.target.value})}
                            rows="3"
                            className="w-full rounded-xl border border-border-200 bg-surface-0 p-3 text-text-900 focus:border-brand-500 transition-all outline-none resize-none"
                        />
                    </div>

                    <div className="flex gap-3 rounded-xl bg-brand-50 p-4 border border-brand-200">
                        <Info className="text-brand-500 shrink-0 mt-0.5" size={18} />
                        <p className="text-sm text-brand-700 leading-relaxed font-medium">
                            Changes will be saved and updated across the organization immediately.
                        </p>
                    </div>
                </div>

                <div className="border-t border-border-200 p-6 bg-surface-0 space-y-3">
                    {!isConfirmingDelete ? (
                        <div className="flex gap-3">
                            <button
                                onClick={() => setIsConfirmingDelete(true)}
                                className="flex items-center justify-center rounded-xl border border-border-200 bg-surface-0 p-3.5 text-text-500 hover:text-danger-text hover:bg-danger-bg hover:border-danger-border transition-all group"
                                title="Delete Room"
                            >
                                <Trash2 size={20} className="group-hover:scale-110 transition-transform" />
                            </button>
                            
                            <button
                                onClick={handleClose}
                                className="flex-[2] rounded-xl bg-surface-0 border border-border-300 p-3.5 font-semibold text-text-700 hover:bg-surface-100 transition-all"
                            >
                                Cancel
                            </button>

                            <button
                                onClick={async () => {
                                    const roomId = room?.RoomID ?? room?.id ?? formData.id;
                                    const idCheck = validateId(roomId, 'Room ID');
                                    if (!idCheck.isValid) {
                                        setErrorMessage(idCheck.error);
                                        setIsErrorOpen(true);
                                        return;
                                    }

                                    const nameCheck = validateRoomName(formData.name);
                                    if (!nameCheck.isValid) {
                                        setErrorMessage(nameCheck.error);
                                        setIsErrorOpen(true);
                                        return;
                                    }

                                    const locationCheck = validateRoomLocation(formData.location);
                                    if (!locationCheck.isValid) {
                                        setErrorMessage(locationCheck.error);
                                        setIsErrorOpen(true);
                                        return;
                                    }

                                    const capacityCheck = validateRoomCapacity(formData.capacity);
                                    if (!capacityCheck.isValid) {
                                        setErrorMessage(capacityCheck.error);
                                        setIsErrorOpen(true);
                                        return;
                                    }

                                    const featuresCheck = validateRoomFeatures(formData.features);
                                    if (!featuresCheck.isValid) {
                                        setErrorMessage(featuresCheck.error);
                                        setIsErrorOpen(true);
                                        return;
                                    }

                                    const cleanCategoryIds = [];
                                    if (Array.isArray(formData.category_ids)) {
                                        for (const catId of formData.category_ids) {
                                            const cCheck = validateUuid(catId, 'Category ID');
                                            if (!cCheck.isValid) {
                                                setErrorMessage(cCheck.error);
                                                setIsErrorOpen(true);
                                                return;
                                            }
                                            cleanCategoryIds.push(cCheck.value);
                                        }
                                    }

                                    setIsSaving(true);
                                    try {
                                        const res = await onSave(idCheck.value, {
                                            name: nameCheck.value,
                                            location: locationCheck.value,
                                            capacity: capacityCheck.value,
                                            features: featuresCheck.value,
                                            category_ids: cleanCategoryIds
                                        });
                                        if (res && !res.success) {
                                            setErrorMessage(res.error || 'Failed to save room changes.');
                                            setIsErrorOpen(true);
                                        }
                                    } catch (err) {
                                        setErrorMessage(err.message || 'Failed to save room changes.');
                                        setIsErrorOpen(true);
                                    } finally {
                                        setIsSaving(false);
                                    }
                                }}
                                disabled={isSaving || isDeleting}
                                className="flex-[3] rounded-xl bg-brand-600 p-3.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                            >
                                <Save size={18} /> {isSaving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    ) : (
                        <div className="flex gap-3 animate-in fade-in slide-in-from-bottom-2">
                            <button
                                onClick={async () => {
                                    const roomId = room?.RoomID ?? room?.id ?? formData.id;
                                    const idCheck = validateId(roomId, 'Room ID');
                                    if (!idCheck.isValid) {
                                        setErrorMessage(idCheck.error);
                                        setIsErrorOpen(true);
                                        return;
                                    }
                                    setIsDeleting(true);
                                    try {
                                        const res = await onDelete(idCheck.value);
                                        if (res && !res.success) {
                                            setErrorMessage(res.error || 'Failed to delete room.');
                                            setIsErrorOpen(true);
                                        }
                                    } catch (err) {
                                        setErrorMessage(err.message || 'Failed to delete room.');
                                        setIsErrorOpen(true);
                                    } finally {
                                        setIsDeleting(false);
                                    }
                                }}
                                disabled={isSaving || isDeleting}
                                className="flex-[3] rounded-xl bg-danger-text p-3.5 font-semibold text-white hover:bg-danger-text/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                            >
                                <Trash2 size={18} /> {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                                onClick={() => setIsConfirmingDelete(false)}
                                disabled={isSaving || isDeleting}
                                className="flex-[2] rounded-xl bg-surface-0 border border-border-300 p-3.5 font-semibold text-text-700 hover:bg-surface-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                Cancel
                            </button>
                        </div>
                    )}
                </div>
                
            </div>

            <ErrorPopup
                isOpen={isErrorOpen}
                message={errorMessage}
                onClose={() => setIsErrorOpen(false)}
            />
        </div>
    );
}

export default EditRooms;