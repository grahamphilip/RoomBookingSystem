import React, { useState, useEffect, useMemo } from 'react';
import {
    ChevronLeft, ChevronRight,
    Calendar, Clock, User as UserIcon, Inbox, X, Building2
} from 'lucide-react';
import fetchData from './DAL/FetchData';
import PopUp from './PopUps/editBooking';

const toKey = (dateLike) => {
    const d = new Date(dateLike);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isSameDay = (a, b) => toKey(a) === toKey(b);
const MONTH_LABEL = (d) => d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

const BookingChip = ({ booking, isPast, onClick }) => (
    <button
        onClick={(e) => { e.stopPropagation(); onClick(booking); }}
        className={`w-full text-left px-2 py-1 rounded-md text-[11px] font-semibold truncate border transition-colors ${
            isPast
                ? 'bg-surface-100 text-text-500 border-border-200 hover:bg-border-200/50'
                : 'bg-brand-600 text-white border-brand-700 hover:bg-brand-700'
        }`}
        title={`${booking.Title} · ${booking.RoomName} · ${booking.BookingStartTime}-${booking.BookingEndTime}`}
    >
        {booking.BookingStartTime?.substring(0, 5)} {booking.Title}
    </button>
);

const DayDetailPanel = ({ date, bookings, todayKey, onEdit, onClose }) => {
    if (!date) return null;
    const isPast = toKey(date) < todayKey;

    return (
        <div className="bg-surface-0 border border-border-200 rounded-2xl p-5 mt-5 animate-slide-up w-full">
            <div className="flex items-center justify-between mb-4">
                <div className="overflow-hidden">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                        isPast ? 'bg-surface-100 text-text-500' : 'bg-brand-50 text-brand-600'
                    }`}>
                        {isPast ? 'Past' : 'Upcoming'}
                    </span>
                    <h3 className="text-lg font-bold text-text-900 truncate">
                        {date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                    </h3>
                </div>
                <button
                    onClick={onClose}
                    className="text-text-500 hover:text-text-900 hover:bg-surface-100 rounded-lg p-1.5 transition-colors shrink-0"
                    aria-label="Close day details"
                >
                    <X size={18} />
                </button>
            </div>

            {bookings.length === 0 ? (
                <p className="text-text-500 text-sm py-6 text-center">No bookings scheduled for this day.</p>
            ) : (
                <div className="space-y-2.5">
                    {bookings
                        .slice()
                        .sort((a, b) => a.BookingStartTime.localeCompare(b.BookingStartTime))
                        .map((b) => (
                            <div
                                key={b.BookingID}
                                onClick={() => onEdit(b)}
                                className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-border-200 hover:border-brand-500 hover:bg-brand-50/60 cursor-pointer transition-all group gap-3"
                            >
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="w-9 h-9 rounded-lg bg-surface-100 group-hover:bg-brand-600 group-hover:text-white flex items-center justify-center text-brand-600 transition-colors shrink-0">
                                        <Building2 size={16} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-text-900 text-sm truncate">{b.Title}</p>
                                        <p className="text-xs text-text-500 truncate">{b.RoomName}</p>
                                    </div>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-700 bg-surface-100 group-hover:bg-surface-0 px-2.5 py-1 rounded-lg border border-border-200 shrink-0 w-fit">
                                    <Clock size={12} className="text-brand-500 shrink-0" />
                                    {b.BookingStartTime?.substring(0, 5)} – {b.BookingEndTime?.substring(0, 5)}
                                </span>
                            </div>
                        ))}
                </div>
            )}
        </div>
    );
};

const CalendarView = ({ bookings, onEdit }) => {
    const [monthCursor, setMonthCursor] = useState(() => {
        const d = new Date();
        d.setDate(1);
        return d;
    });
    const [selectedDate, setSelectedDate] = useState(null);

    const todayKey = toKey(new Date());

    const bookingsByDay = useMemo(() => {
        const map = new Map();
        bookings.forEach((b) => {
            const key = toKey(b.BookingDate);
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(b);
        });
        return map;
    }, [bookings]);

    const gridDays = useMemo(() => {
        const firstOfMonth = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1);
        const startOffset = firstOfMonth.getDay();
        const gridStart = new Date(firstOfMonth);
        gridStart.setDate(firstOfMonth.getDate() - startOffset);

        return Array.from({ length: 42 }, (_, i) => {
            const d = new Date(gridStart);
            d.setDate(gridStart.getDate() + i);
            return d;
        });
    }, [monthCursor]);

    const goToMonth = (delta) => {
        setMonthCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
        setSelectedDate(null);
    };

    const selectedBookings = selectedDate ? (bookingsByDay.get(toKey(selectedDate)) || []) : [];

    return (
        <div className="w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-text-900 flex items-center gap-2">
                        <Calendar size={18} className="text-brand-600 shrink-0" />
                        <span>{MONTH_LABEL(monthCursor)}</span>
                    </h2>
                    <div className="hidden sm:flex items-center gap-3 text-xs font-medium text-text-500 pl-3 border-l border-border-200">
                        <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-brand-600" /> Upcoming
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-border-300" /> Past
                        </span>
                    </div>
                </div>

                <div className="inline-flex items-center bg-surface-0 border border-border-200 rounded-lg overflow-hidden w-fit">
                    <button
                        onClick={() => goToMonth(-1)}
                        className="p-2 text-text-500 hover:text-brand-600 hover:bg-surface-50 transition-colors border-r border-border-200"
                        aria-label="Previous month"
                    >
                        <ChevronLeft size={15} />
                    </button>
                    <button
                        onClick={() => {
                            const d = new Date();
                            d.setDate(1);
                            setMonthCursor(d);
                            setSelectedDate(null);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-text-700 hover:text-brand-600 hover:bg-surface-50 transition-colors border-r border-border-200"
                    >
                        Today
                    </button>
                    <button
                        onClick={() => goToMonth(1)}
                        className="p-2 text-text-500 hover:text-brand-600 hover:bg-surface-50 transition-colors"
                        aria-label="Next month"
                    >
                        <ChevronRight size={15} />
                    </button>
                </div>
            </div>

            <div className="bg-surface-0 border border-brand-200 rounded-2xl overflow-hidden w-full">
                <div className="w-full">
                    <div className="w-full">
                        <div className="grid grid-cols-7 border-b border-brand-200 bg-brand-50">
                            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                                <div key={d} className="py-2 sm:py-2.5 text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-brand-700">
                                    {d}
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7">
                            {gridDays.map((day, idx) => {
                                const key = toKey(day);
                                const inMonth = day.getMonth() === monthCursor.getMonth();
                                const isToday = key === todayKey;
                                const isPast = key < todayKey;
                                const dayBookings = bookingsByDay.get(key) || [];
                                const isSelected = selectedDate && isSameDay(day, selectedDate);

                                return (
                                    <div
                                        key={idx}
                                        onClick={() => setSelectedDate(day)}
                                        className={`min-h-[4.25rem] sm:min-h-[6.25rem] p-1 sm:p-2 border-b border-r border-border-200 last:border-r-0 cursor-pointer transition-colors min-w-0 ${
                                            inMonth ? 'bg-surface-0 hover:bg-brand-50/40' : 'bg-surface-50/80'
                                        } ${isSelected ? 'ring-2 ring-inset ring-brand-500 bg-brand-50/50' : ''}`}
                                    >
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span
                                                className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full ${
                                                    isToday
                                                        ? 'bg-brand-600 text-white'
                                                        : inMonth
                                                        ? 'text-text-700'
                                                        : 'text-border-300'
                                                }`}
                                            >
                                                {day.getDate()}
                                            </span>
                                            {dayBookings.length > 3 && (
                                                <span className="text-[10px] font-semibold text-text-500">+{dayBookings.length - 3}</span>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            {dayBookings.slice(0, 3).map((b) => (
                                                <BookingChip
                                                    key={b.BookingID}
                                                    booking={b}
                                                    isPast={isPast}
                                                    onClick={() => setSelectedDate(day)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            <DayDetailPanel
                date={selectedDate}
                bookings={selectedBookings}
                todayKey={todayKey}
                onEdit={(b) => onEdit(b.BookingID, b.Title, b.Description, b.BookingStartTime, b.BookingEndTime, b.BookingDate)}
                onClose={() => setSelectedDate(null)}
            />
        </div>
    );
};

function ProfilePage({ userProfile = null }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [department, setDepartment] = useState(null);

    const loadData = async () => {
        const userData = await fetchData.getUserData();
        if (!userData) return;
        const data = await fetchData.fetchUserBookings(userData.id, true);
        setBookings(data || []);
    };

    useEffect(() => {
        let isMounted = true;
        const initializeProfile = async () => {
            setLoading(true);
            try {
                const userData = await fetchData.getUserData();
                if (!isMounted || !userData) return;
                setUser(userData);

                const [profileData, bookingsData] = await Promise.all([
                    userProfile ? Promise.resolve(userProfile) : fetchData.getCurrentUser(),
                    fetchData.fetchUserBookings(userData.id)
                ]);

                if (!isMounted) return;
                setBookings(bookingsData || []);

                if (profileData?.DepartmentID) {
                    const deptName = await fetchData.GetDepartmentName(parseInt(profileData.DepartmentID, 10));
                    if (isMounted) setDepartment(deptName);
                }
            } catch (error) {
                console.error("Error loading profile: ", error);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        initializeProfile();
        return () => { isMounted = false; };
    }, [userProfile]);

    const [popupConfig, setPopupConfig] = useState({
        isOpen: false,
        type: 'success',
        title: '',
        message: '',
        BookingID: 0,
        timeDuration: '',
        bookingDate: '',
        description: ''
    });

    function handleBookingClick(id, title, description, startTime, endTime, bookingDate) {
        setPopupConfig({
            isOpen: true,
            type: 'success',
            title: title,
            message: `Edit Booking`,
            BookingID: id,
            timeDuration: `${startTime} - ${endTime}`,
            description: description,
            bookingDate: bookingDate
        });
    }

    const todayKey = toKey(new Date());
    const upcomingCount = useMemo(
        () => bookings.filter((b) => toKey(b.BookingDate) >= todayKey).length,
        [bookings, todayKey]
    );

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            {/* Forest Green Profile Summary Header */}
            <div className="bg-brand-600 rounded-2xl p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
                {loading ? (
                    <div className="flex items-center gap-4 w-full">
                        <div className="w-16 h-16 rounded-2xl bg-white/15 animate-pulse shrink-0" />
                        <div className="space-y-2 flex-1">
                            <div className="h-5 w-40 bg-white/15 rounded animate-pulse" />
                            <div className="h-3.5 w-56 bg-white/15 rounded animate-pulse" />
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex items-center gap-4 min-w-0">
                            <div className="relative shrink-0">
                                <div className="w-16 h-16 bg-white/15 border border-white/25 rounded-2xl flex items-center justify-center text-white">
                                    <UserIcon size={28} strokeWidth={1.8} />
                                </div>
                                <div className="absolute -bottom-1 -right-1 bg-brand-200 w-4 h-4 rounded-full border-2 border-brand-600" />
                            </div>

                            <div className="min-w-0">
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h1 className="text-2xl font-bold text-white tracking-tight truncate">
                                        {user?.user_metadata?.Firstname || 'My Bookings'}
                                    </h1>
                                    {department && (
                                        <span className="text-xs font-semibold text-white bg-white/15 border border-white/20 px-2.5 py-0.5 rounded-full">
                                            {department}
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-brand-200 mt-0.5">
                                    Select any date below to inspect or modify your room reservations.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <div className="px-4 py-2.5 rounded-xl bg-white/15 border border-white/20 text-center min-w-[100px]">
                                <span className="block text-xl font-bold text-white leading-tight">{upcomingCount}</span>
                                <span className="text-[11px] font-semibold text-brand-200 uppercase tracking-wider">Upcoming</span>
                            </div>
                            <div className="px-4 py-2.5 rounded-xl bg-brand-700/60 border border-white/15 text-center min-w-[100px]">
                                <span className="block text-xl font-bold text-white leading-tight">{bookings.length}</span>
                                <span className="text-[11px] font-semibold text-brand-200 uppercase tracking-wider">Total</span>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Calendar / Empty State */}
            {loading ? (
                <div className="bg-surface-0 border border-border-200 rounded-2xl py-20 flex flex-col items-center justify-center text-text-500">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-border-200 border-t-brand-600 mb-3"></div>
                    <p className="text-sm font-medium">Loading your bookings...</p>
                </div>
            ) : bookings.length > 0 ? (
                <CalendarView bookings={bookings} onEdit={handleBookingClick} />
            ) : (
                <div className="bg-surface-0 border border-border-200 rounded-2xl py-20 flex flex-col items-center justify-center text-center px-6">
                    <div className="w-12 h-12 rounded-xl bg-surface-100 text-text-500 flex items-center justify-center mb-3">
                        <Inbox size={22} />
                    </div>
                    <h3 className="text-base font-bold text-text-900">No bookings yet</h3>
                    <p className="text-xs text-text-500 mt-1">Head to the Schedule tab to reserve a room.</p>
                </div>
            )}

            {popupConfig.isOpen && (
                <PopUp
                    key={popupConfig.BookingID}
                    isOpen={popupConfig.isOpen}
                    type={popupConfig.type}
                    title={popupConfig.title}
                    message={popupConfig.message}
                    BookingID={popupConfig.BookingID}
                    timeDuration={popupConfig.timeDuration}
                    bookingDate={popupConfig.bookingDate}
                    description={popupConfig.description}
                    onClose={async () => {
                        setPopupConfig({ ...popupConfig, isOpen: false });
                        await loadData();
                    }}
                />
            )}
        </div>
    );
}

export default ProfilePage;
