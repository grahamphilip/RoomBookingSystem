import React from 'react';
import { Calendar, CalendarCheck, Shield, LogOut } from 'lucide-react';

/**
 * Persistent Forest Green application shell providing unified navigation,
 * strong brand presence, and user controls across all workspace views.
 */
export function AppShell({
  activePage = 'menu',
  userProfile,
  userRole = 'STANDARD',
  onNavigate,
  onLogout,
  children,
}) {
  const firstName = userProfile?.Firstname || '';
  const surname = userProfile?.Surname || '';
  const fullName = `${firstName} ${surname}`.trim() || 'Account';
  const initials =
   `${firstName.charAt(0)}${surname.charAt(0)}`.toUpperCase() ||
    firstName.charAt(0).toUpperCase() ||
   'U';

  const navItems = [
    { id: 'menu', label: 'Schedule', icon: Calendar },
    { id: 'profile', label: 'My Bookings', icon: CalendarCheck },
    ...(userRole === 'ADMIN' ? [{ id: 'admin', label: 'Admin', icon: Shield }] : []),
  ];

  return (
    <div className="min-h-screen bg-surface-50 flex flex-col w-full max-w-[100vw] overflow-x-hidden">
      {/* Sticky Forest Green Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-brand-600 border-b border-brand-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Primary Navigation */}
          <nav className="flex items-center gap-1 bg-brand-700/75 p-1 rounded-xl border border-white/10">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-surface-0 text-brand-700'
                      : 'text-brand-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon size={15} className={isActive ? 'text-brand-600' : 'text-brand-200'} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* User Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={() => onNavigate('profile')}
              className="hidden md:flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border border-white/15 bg-brand-700/60 hover:bg-brand-700 transition-colors"
              title="View your profile & bookings"
            >
              <div className={`w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center ${
                userRole === 'ADMIN' ? 'bg-accent-600' : 'bg-brand-500'
              }`}>
                {initials}
              </div>
              <div className="flex flex-col text-left leading-tight">
                <span className="text-xs font-semibold text-white max-w-[120px] truncate">
                  {fullName}
                </span>
                <span className="text-[10px] font-medium text-brand-200 capitalize">
                  {userRole === 'ADMIN' ? 'Administrator' : 'Member'}
                </span>
              </div>
            </button>

            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-brand-200 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/15 transition-colors"
              title="Sign Out"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
    </div>
  );
}

export default AppShell;
