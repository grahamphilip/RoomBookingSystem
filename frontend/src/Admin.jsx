import React, { useState } from 'react';
import { Monitor, Users, BarChart3 } from 'lucide-react';
import ManageUsers from './ManageUsers';
import ManageRooms from './ManageRooms';
import ReportsPanel from './ReportsPanel';

const ADMIN_TABS = [
    { id: 'rooms', label: 'Rooms', icon: Monitor },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
];

function AdminPage() {
    const [view, setView] = useState('rooms');

    return (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
            {/* Forest Green Admin Banner & Tab Bar */}
            <div className="bg-brand-600 rounded-2xl p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                        Administration
                    </h1>
                    <p className="text-sm text-brand-200 mt-0.5">
                        Manage workspace rooms, member accounts, and booking analytics.
                    </p>
                </div>

                <div className="inline-flex flex-wrap items-center gap-1 bg-brand-700/75 p-1 rounded-xl border border-white/15 w-fit">
                    {ADMIN_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = view === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setView(tab.id)}
                                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                    isActive
                                        ? 'bg-surface-0 text-brand-700'
                                        : 'text-brand-200 hover:text-white hover:bg-white/10'
                                }`}
                            >
                                <Icon size={14} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Active Admin Section */}
            {view === 'rooms' && <ManageRooms embedded />}
            {view === 'users' && <ManageUsers embedded />}
            {view === 'reports' && <ReportsPanel embedded />}
        </div>
    );
}

export default AdminPage;
