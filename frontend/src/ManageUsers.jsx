import React, { useEffect, useState } from 'react';
import fetchData from './DAL/FetchData';
import InviteUser from './InviteUser';
import ErrorPopup from './PopUps/ErrorPopUp';
import { ArrowLeft, UserMinus, Lock, ChevronLeft, ChevronRight, UserPlus } from 'lucide-react';
import { supabase } from './supabaseClient';
import { validateUuid, validateEmail } from './lib/validation.js';

function ManageUsers({ onGoBack, embedded = false }) {
    const [activeTab, setActiveTab] = useState('active');
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentUserId, setCurrentUserId] = useState(null);
    
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10; 
    
    const [confirmingAdminId, setConfirmingAdminId] = useState(null);
    const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
    const [confirmingUnlockId, setConfirmingUnlockId] = useState(null); 
    
    const [toast, setToast] = useState(null); 
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isErrorPopupOpen, setIsErrorPopupOpen] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    const showToast = (message, type = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000); 
    };

    const showError = (msg) => {
        setErrorMessage(msg);
        setIsErrorPopupOpen(true);
    };

    const fetchUsers = async () => {
        const data = await fetchData.getAllUsers();
        if (Array.isArray(data)) {
            setUsers(data);
        } else {
            console.error("Database Error: Expected an array of users, but received: ", data);
            setUsers([]);
        }
    };

    useEffect(() => {
        let isMounted = true;
        let userChannel = null;

        const loadUsers = async (forceRefresh = false) => {
            const data = await fetchData.getAllUsers(forceRefresh);
            if (!isMounted) return;
            if (Array.isArray(data)) {
                setUsers(data);
            } else {
                console.error("Database Error: Expected an array of users, but received: ", data);
                setUsers([]);
            }
        };

        async function initRealtimeAndData() {
            setIsLoading(true);
            try {
                const [sessionRes, usersData] = await Promise.all([
                    supabase.auth.getSession(),
                    fetchData.getAllUsers()
                ]);

                if (!isMounted) return;

                const session = sessionRes?.data?.session;
                if (session?.user) {
                    setCurrentUserId(session.user.id);
                }
                if (Array.isArray(usersData)) {
                    setUsers(usersData);
                } else {
                    setUsers([]);
                }

                if (session?.access_token) {
                    supabase.realtime.setAuth(session.access_token);
                }
            } catch (err) {
                console.error("Error loading users: ", err);
            } finally {
                if (isMounted) setIsLoading(false);
            }

            if (!isMounted) return;

            const handleRealtimeUpdate = () => {
                if (isMounted) {
                    fetchData.invalidateUserCaches();
                    loadUsers(true);
                }
            };

            userChannel = supabase
                .channel(`manage-users-${Date.now()}`)
                .on(
                   'postgres_changes',
                    { event: '*', schema: 'public', table: 'User' },
                    handleRealtimeUpdate
                )
                .on(
                   'postgres_changes',
                    { event: '*', schema: 'public', table: 'auth_login_attempts' },
                    handleRealtimeUpdate
                )
                .subscribe((status, err) => {
                    if (err) console.error('ManageUsers Realtime error: ', err);
                });
        }

        initRealtimeAndData();

        return () => {
            isMounted = false;
            if (userChannel) {
                supabase.removeChannel(userChannel);
            }
        };
    }, []);

    const activeList = users.filter(u => u.Confirmed);
    const pendingList = users.filter(u => !u.Confirmed);
    const lockedList = users.filter(u => u.IsLocked); 

    let displayedUsers = [];
    if (activeTab === 'active') displayedUsers = activeList;
    else if (activeTab === 'pending') displayedUsers = pendingList;
    else if (activeTab === 'locked') displayedUsers = lockedList;

    const totalPages = Math.ceil(displayedUsers.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginatedUsers = displayedUsers.slice(startIndex, startIndex + itemsPerPage);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setCurrentPage(1); 
    };

    const handleApprove = async (userID) => {
        const idVal = validateUuid(userID, 'User ID');
        if (!idVal.isValid) {
            showError(idVal.error);
            return;
        }
        try {
            await fetchData.approveUser(userID);
            setUsers(prev => prev.map(u =>
                u.UserID === userID ? { ...u, Confirmed: true } : u
            ));
            showToast("User approved successfully.");
        } catch (error) {
            showError("Failed to approve user: " + (error.message || error));
        }
    };

    const handleDeny = async (userID) => {
        const idVal = validateUuid(userID, 'User ID');
        if (!idVal.isValid) {
            showError(idVal.error);
            return;
        }
        try {
            await fetchData.deleteUser(userID);
            setUsers(prev => prev.filter(u => u.UserID !== userID));
            showToast("User request denied.");
        } catch (error) {
            showError("Failed to deny user request: " + (error.message || error));
        }
    };

    const handleToggleAdmin = async (user) => {
        if (!user) {
            setConfirmingAdminId(null);
            return;
        }

        const idVal = validateUuid(user.UserID, 'User ID');
        if (!idVal.isValid) {
            setConfirmingAdminId(null);
            showError(idVal.error);
            return;
        }

        const isAdmin = user.Role.toUpperCase() === 'ADMIN';
        const newRole = isAdmin ? 'standard' : 'admin';
        const originalRole = user.Role;

        setConfirmingAdminId(null);

        setUsers(prev => prev.map(u => 
            u.UserID === user.UserID ? { ...u, Role: newRole } : u
        ));

        try {
            if (isAdmin) {
                await fetchData.removeAdmin(user.UserID);
            } else {
                await fetchData.makeAdmin(user.UserID);
            }
            
            showToast(`Role updated to ${newRole === 'admin' ? 'Administrator' : 'Standard User'}.`);
            
        } catch (error) {
            setUsers(prev => prev.map(u => 
                u.UserID === user.UserID ? { ...u, Role: originalRole } : u
            ));
            
            const msg = error.message || "Failed to update user role.";
            showError(msg); 
        }
    };

    const formatInviteErrorMessage = (rawError, email = '') => {
        const msg = (typeof rawError === 'string' ? rawError : rawError?.message || '').toLowerCase();

        if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
            return email 
                ? `The user"${email}" already exists or has already been invited.` 
                : `This user already exists or has already been invited.`;
        }
        if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('over_email_send_rate_limit')) {
            return `Email rate limit exceeded. Please wait a moment before sending more invitations.`;
        }
        if (msg.includes('invalid email') || msg.includes('unable to validate')) {
            return email 
                ? `"${email}" is not a valid email address.` 
                : `Invalid email address provided.`;
        }
        if (msg.includes('smtp') || msg.includes('sending invite email')) {
            return `Failed to send invitation email to ${email || 'user'}. Please check email configuration.`;
        }
        if (msg.includes('unauthorized') || msg.includes('forbidden') || msg.includes('permission')) {
            return `You do not have permission to invite users.`;
        }

        return (typeof rawError === 'string' ? rawError : rawError?.message) || `Failed to send invitation to ${email || 'user'}.`;
    };

    const handleInviteUser = async (email) => {
        try {
            const { data, error } = await supabase.functions.invoke('invite-student', {
                body: { email: email },
            });

            let rawErrorMsg = '';
            if (error) {
                try {
                    if (error.context && typeof error.context.json === 'function') {
                        const body = await error.context.json();
                        rawErrorMsg = body.error || body.message || error.message;
                    } else {
                        rawErrorMsg = error.message;
                    }
                } catch (e) {
                    rawErrorMsg = error.message;
                }
            }

            if (rawErrorMsg) {
                const formatted = formatInviteErrorMessage(rawErrorMsg, email);
                return { success: false, email, error: formatted };
            }

            return { success: true, email };
        } catch (error) {
            const formatted = formatInviteErrorMessage(error.message, email);
            return { success: false, email, error: formatted };
        }
    };

    const handleUnlockUser = async (user) => {
        if (!user) {
            setConfirmingUnlockId(null);
            return;
        }
        const idVal = validateUuid(user.UserID, 'User ID');
        if (!idVal.isValid) {
            setConfirmingUnlockId(null);
            showError(idVal.error);
            return;
        }
        const emailVal = validateEmail(user.UserEmail);
        if (!emailVal.isValid) {
            setConfirmingUnlockId(null);
            showError(emailVal.error);
            return;
        }

        try {
            const { error } = await supabase.rpc('admin_unlock_user', {
                user_email: user.UserEmail
            });

            if (error) throw error;
            fetchData.invalidateUserCaches();
            showToast(`${user.Firstname} has been successfully unlocked.`);
            
            setUsers(prev => prev.map(u => 
                u.UserID === user.UserID ? { ...u, IsLocked: false } : u
            ));

        } catch (error) {
            console.error("Unlock Error: ", error);
            showError(`Failed to unlock user: ${error.message}`); // Updated to use Popup
        } finally {
            setConfirmingUnlockId(null);
        }
    };

    const handleDeleteUser = async (userId) => {
        const idVal = validateUuid(userId, 'User ID');
        if (!idVal.isValid) {
            setConfirmingDeleteId(null);
            showError(idVal.error);
            return;
        }
        try {
            await fetchData.deleteUser(userId);
            
            setUsers(prev => prev.filter(u => u.UserID !== userId));
            showToast("User deleted successfully.");
            
            if (paginatedUsers.length === 1 && currentPage > 1) {
                setCurrentPage(prev => prev - 1);
            }
        } catch (error) {
            showError("Failed to delete user: " + (error.message || error)); // Updated to use Popup
        }
        setConfirmingDeleteId(null);
    };

    return (
        <div className={embedded ? "w-full space-y-5 relative" : "min-h-screen bg-surface-50 p-4 md:p-8 font-sans relative w-full max-w-[100vw] overflow-x-hidden"}>
            <div className={embedded ? "w-full space-y-5" : "max-w-7xl mx-auto w-full space-y-5"}>
                
                {!embedded && onGoBack && (
                    <button onClick={onGoBack} className="flex items-center gap-2 text-text-500 hover:text-brand-600 text-sm font-semibold transition-all">
                        <ArrowLeft size={16} /> Back to Panel
                    </button>
                )}

                {/* Toolbar: Status Tabs + Invite CTA */}
                <div className="bg-brand-50/80 p-3.5 rounded-2xl border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                    <div className="flex flex-wrap bg-surface-0 border border-brand-200 p-1 rounded-xl w-fit">
                        <button onClick={() => handleTabChange('active')}
                            className={`px-3.5 py-1.5 rounded-lg font-semibold text-xs transition-all ${activeTab === 'active' ? 'bg-brand-600 text-white' : 'text-text-700 hover:bg-brand-50'}`}>
                            Active ({activeList.length})
                        </button>
                        <button onClick={() => handleTabChange('pending')}
                            className={`px-3.5 py-1.5 rounded-lg font-semibold text-xs transition-all ${activeTab === 'pending' ? 'bg-warning-bg text-warning-text border border-warning-border' : 'text-text-700 hover:bg-brand-50'}`}>
                            Requests ({pendingList.length})
                        </button>
                        <button onClick={() => handleTabChange('locked')}
                            className={`px-3.5 py-1.5 rounded-lg font-semibold text-xs transition-all flex items-center gap-1.5 ${activeTab === 'locked' ? 'bg-danger-bg text-danger-text border border-danger-border' : 'text-text-700 hover:bg-brand-50'}`}>
                            <Lock size={12} /> Locked ({lockedList.length})
                        </button>
                    </div>

                    <button
                        onClick={() => setIsInviteModalOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 bg-brand-600 text-white px-4 py-2 rounded-lg font-semibold text-xs hover:bg-brand-700 transition-all w-fit"
                    >
                        <UserPlus size={15} />
                        Invite User
                    </button>
                </div>

                <InviteUser 
                    isOpen={isInviteModalOpen} 
                    onClose={(isSuccess) => {
                        setIsInviteModalOpen(false);
                        if (isSuccess) {
                            showToast("Invitation(s) sent successfully.");
                        }
                    }} 
                    onInviteUser={handleInviteUser} 
                />

                <div className="bg-surface-0 rounded-2xl border border-brand-200 overflow-hidden w-full flex flex-col">
                    <div className="w-full max-w-full overflow-x-auto">
                        <table className="w-full text-left min-w-[680px]">
                            <thead>
                                <tr className="bg-brand-50 border-b border-brand-200 text-brand-700 text-[11px] uppercase font-bold tracking-wider">
                                    <th className="px-5 py-3.5">User</th>
                                    <th className="px-5 py-3.5 text-center">Role</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border-200">
                                {isLoading ? (
                                    [...Array(5)].map((_, index) => (
                                        <tr key={index} className="animate-pulse">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-9 w-9 rounded-full bg-surface-100 shrink-0" />
                                                    <div className="space-y-1.5 flex-1">
                                                        <div className="h-3.5 bg-surface-100 rounded w-36" />
                                                        <div className="h-3 bg-surface-100 rounded w-48" />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-center"><div className="h-5 bg-surface-100 rounded-full w-24 mx-auto" /></td>
                                            <td className="px-5 py-4 flex justify-end"><div className="h-7 bg-surface-100 rounded-lg w-24" /></td>
                                        </tr>
                                    ))
                                ) : paginatedUsers.length > 0 ? (
                                    paginatedUsers.map((user) => (
                                        <tr key={user.UserID} className="hover:bg-surface-50 transition-colors">
                                            <td className="px-5 py-4 text-text-900 font-semibold">
                                                <div className="flex items-center gap-3">
                                                    <div className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-white text-xs font-bold ${user.Role.toUpperCase() === 'ADMIN' ? 'bg-brand-600' : 'bg-text-500'}`}>
                                                        {user.Firstname?.charAt(0)}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-sm">{user.Firstname} {user.Surname}</span>
                                                        <span className="text-xs font-normal text-text-500">{user.UserEmail}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            
                                            <td className="px-5 py-4 text-center">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${user.Role.toUpperCase() === 'ADMIN' ? 'bg-brand-50 text-brand-600 ring-brand-200' : 'bg-surface-100 text-text-700 ring-border-200'}`}>
                                                    {user.Role === 'admin' ? 'Administrator' : 'Standard User'}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-2 items-center">
                                                    
                                                    {user.UserID === currentUserId ? (
                                                        <span className="text-[11px] font-semibold text-text-500 uppercase tracking-wider bg-surface-100 px-2.5 py-1 rounded-md border border-border-200 cursor-default select-none">
                                                            You
                                                        </span>
                                                    ) : (
                                                        <>
                                                            {activeTab === 'active' && (
                                                                <>
                                                                    {confirmingAdminId === user.UserID ? (
                                                                        <div className="flex gap-1.5">
                                                                            <button 
                                                                                onClick={() => handleToggleAdmin(user)} 
                                                                                className="bg-brand-600 text-white px-3 py-1.5 rounded-lg font-semibold text-xs hover:bg-brand-700 transition-all shrink-0"
                                                                            >
                                                                                Confirm 
                                                                            </button>
                                                                            <button 
                                                                                onClick={() => setConfirmingAdminId(null)}
                                                                                className="bg-surface-100 text-text-700 px-3 py-1.5 rounded-lg font-semibold text-xs hover:bg-border-200 transition-all shrink-0"
                                                                            >
                                                                                Cancel
                                                                            </button>
                                                                        </div>
                                                                    ) : (
                                                                        <button 
                                                                            onClick={() => {
                                                                                setConfirmingAdminId(user.UserID);
                                                                                setConfirmingDeleteId(null);
                                                                            }} 
                                                                            className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-all ring-1 ring-inset whitespace-nowrap ${
                                                                                user.Role.toUpperCase() === 'ADMIN' 
                                                                                ? 'bg-danger-bg text-danger-text ring-danger-border hover:bg-danger-text hover:text-white' 
                                                                                : 'bg-brand-50 text-brand-600 ring-brand-200 hover:bg-brand-600 hover:text-white'
                                                                            }`}
                                                                        >
                                                                            {user.Role.toUpperCase() === 'ADMIN' ? 'Remove Admin' : 'Make Admin'}
                                                                        </button>
                                                                    )}

                                                                    <div className="w-[1px] h-4 bg-border-200 mx-0.5" />
                                                                    
                                                                    {confirmingDeleteId === user.UserID ? (
                                                                        <div className="flex gap-1.5">
                                                                            <button 
                                                                                onClick={() => handleDeleteUser(user.UserID)} 
                                                                                className="bg-danger-text text-white px-3 py-1.5 rounded-lg font-semibold text-xs shrink-0 hover:bg-danger-text/90 transition-colors"
                                                                            >
                                                                                Delete
                                                                            </button>
                                                                            <button 
                                                                                onClick={() => setConfirmingDeleteId(null)} 
                                                                                className="bg-surface-100 text-text-700 px-3 py-1.5 rounded-lg font-semibold text-xs hover:bg-border-200 shrink-0"
                                                                            >
                                                                                Cancel
                                                                            </button>
                                                                        </div>
                                                                    ) : (
                                                                        <button 
                                                                            onClick={() => {
                                                                                setConfirmingDeleteId(user.UserID);
                                                                                setConfirmingAdminId(null);
                                                                            }} 
                                                                            className="p-1.5 text-text-500 hover:text-danger-text hover:bg-danger-bg rounded-lg transition-colors shrink-0"
                                                                            title="Delete User"
                                                                        >
                                                                            <UserMinus size={16} />
                                                                        </button>
                                                                    )}
                                                                </>
                                                            )}

                                                            {activeTab === 'pending' && (
                                                                <div className="flex gap-1.5">
                                                                    <button
                                                                        className="px-3 py-1.5 bg-success-bg text-success-text rounded-lg font-semibold text-xs hover:bg-success-text hover:text-white transition-all ring-1 ring-success-border"
                                                                        onClick={() => handleApprove(user.UserID)} 
                                                                    >
                                                                        Approve
                                                                    </button>

                                                                    <button
                                                                        className="px-3 py-1.5 bg-danger-bg text-danger-text rounded-lg font-semibold text-xs hover:bg-danger-text hover:text-white transition-all ring-1 ring-danger-border"
                                                                        onClick={() => handleDeny(user.UserID)}
                                                                    >
                                                                        Deny
                                                                    </button>
                                                                </div>
                                                            )}

                                                            {activeTab === 'locked' && (
                                                                <>
                                                                    {confirmingUnlockId === user.UserID ? (
                                                                        <div className="flex gap-1.5">
                                                                            <button 
                                                                                onClick={() => handleUnlockUser(user)}
                                                                                className="bg-success-text text-white px-3 py-1.5 rounded-lg font-semibold text-xs hover:bg-success-text/90 transition-all shrink-0"
                                                                            >
                                                                                Confirm
                                                                            </button>
                                                                            <button 
                                                                                onClick={() => setConfirmingUnlockId(null)}
                                                                                className="bg-surface-100 text-text-700 px-3 py-1.5 rounded-lg font-semibold text-xs hover:bg-border-200 transition-all shrink-0"
                                                                            >
                                                                                Cancel
                                                                            </button>
                                                                        </div>
                                                                    ) : (
                                                                        <button 
                                                                            onClick={() => setConfirmingUnlockId(user.UserID)}
                                                                            className="px-3 py-1.5 rounded-lg font-semibold text-xs transition-all ring-1 ring-inset bg-success-bg text-success-text ring-success-border hover:bg-success-text hover:text-white whitespace-nowrap shrink-0"
                                                                        >
                                                                            Unlock User
                                                                        </button>
                                                                    )}
                                                                </>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="3" className="px-6 py-12 text-center text-text-500 text-sm">
                                            No users found in this category.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Controls */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-5 py-3.5 border-t border-border-200 bg-surface-50">
                            <span className="text-xs font-medium text-text-500">
                                Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, displayedUsers.length)} of {displayedUsers.length}
                            </span>
                            
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-0 border border-border-200 text-text-700 text-xs font-semibold hover:bg-surface-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                >
                                    <ChevronLeft size={14} /> Prev
                                </button>
                                <button
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-0 border border-border-200 text-text-700 text-xs font-semibold hover:bg-surface-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                >
                                    Next <ChevronRight size={14} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {toast && (
                <div className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 z-50 whitespace-nowrap ${
                    toast.type === 'error' ? 'bg-danger-text text-white' : 'bg-brand-700 text-white'
                }`}>
                    {toast.message}
                </div>
            )}

            {/* <--- 4. RENDER YOUR NEW ERROR POPUP ---> */}
            <ErrorPopup 
                isOpen={isErrorPopupOpen} 
                message={errorMessage} 
                onClose={() => setIsErrorPopupOpen(false)} 
            />
            
        </div>
    );
}

export default ManageUsers;