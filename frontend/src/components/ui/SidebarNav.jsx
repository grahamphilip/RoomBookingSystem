import React from 'react';
import { Calendar, User, LogOut, Shield, ChevronRight } from 'lucide-react';
import Badge from './Badge';

/**
 * Sidebar navigation styled with Forest Green brand accents and clean white surfaces.
 */
export function SidebarNav({
  activePage = 'menu',
  userRole = 'STANDARD',
  userConfirmed = false,
  onNavigate,
  onLogout
}) {
  return (
    <aside className="w-full md:w-64 bg-surface-0 border-r border-border-200 flex flex-col justify-between p-5 shrink-0">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 pb-6 border-b border-border-200 mb-6">
          <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-base">
            RB
          </div>
          <div className="flex flex-col">
            <h1 className="font-bold text-sm tracking-tight text-text-900 uppercase">
              Room<span className="text-brand-600">Booking</span>
            </h1>
            <span className="text-[10px] text-text-500 uppercase tracking-widest">
              Workspace v2.4
            </span>
          </div>
        </div>

        {/* Status Badge */}
        <div className="mb-6 p-3 bg-surface-50 border border-border-200 rounded-xl">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-500">Account Status</span>
            <Badge variant={userConfirmed ? "confirmed" : "pending"} size="sm">
              {userConfirmed ? "Verified" : "Pending"}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-xs text-text-700">
            <span>Role</span>
            <span className="font-semibold text-brand-600">{userRole}</span>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex flex-col gap-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-500 px-2 mb-1">
            System Modules
          </span>

          <button
            onClick={() => onNavigate('menu')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
              activePage === 'menu'
                ? 'bg-brand-50 text-brand-600 border border-brand-200'
                : 'text-text-700 hover:text-text-900 hover:bg-surface-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Calendar size={15} />
              <span>Schedule Matrix</span>
            </div>
            {activePage === 'menu' && <ChevronRight size={14} />}
          </button>

          <button
            onClick={() => onNavigate('profile')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
              activePage === 'profile'
                ? 'bg-brand-50 text-brand-600 border border-brand-200'
                : 'text-text-700 hover:text-text-900 hover:bg-surface-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <User size={15} />
              <span>My Profile</span>
            </div>
            {activePage === 'profile' && <ChevronRight size={14} />}
          </button>

          {userRole === 'ADMIN' && (
            <button
              onClick={() => onNavigate('admin')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                activePage === 'admin'
                  ? 'bg-brand-50 text-brand-600 border border-brand-200'
                  : 'text-text-700 hover:text-text-900 hover:bg-surface-100 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Shield size={15} />
                <span>Admin Operations</span>
              </div>
              {activePage === 'admin' && <ChevronRight size={14} />}
            </button>
          )}
        </nav>
      </div>

      {/* Footer / Sign Out */}
      <div className="pt-4 border-t border-border-200 mt-6">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-danger-text hover:bg-danger-bg border border-transparent hover:border-danger-border transition-all"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}

export default SidebarNav;
