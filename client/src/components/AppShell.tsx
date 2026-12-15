import React, { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  SquaresFour,
  Buildings,
  PlusCircle,
  ListChecks,
  CheckSquare,
  Bell,
  Users,
  SignOut,
  TrainSimple,
} from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { UserRole } from '../types';
import type { Icon } from '@phosphor-icons/react';

interface NavItem {
  label: string;
  path: string;
  icon: Icon;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: SquaresFour, roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
  { label: 'Approvals', path: '/approvals', icon: CheckSquare, roles: ['HOD', 'PRINCIPAL', 'VENUE_INCHARGE'] },
  { label: 'Venues', path: '/venues', icon: Buildings, roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
  { label: 'New booking', path: '/bookings/new', icon: PlusCircle, roles: ['ORGANIZER'] },
  { label: 'My bookings', path: '/bookings/mine', icon: ListChecks, roles: ['ORGANIZER'] },
  { label: 'Users', path: '/admin/users', icon: Users, roles: ['ADMIN'] },
  { label: 'Notifications', path: '/notifications', icon: Bell, roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  // Add noindex on logged-in routes
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const visible = NAV_ITEMS.filter((i) => user && i.roles.includes(user.role));
  const mobileItems = visible.slice(0, 4);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-hidden">
      <a
        href="#app-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 btn-primary"
      >
        Skip to content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-60 bg-surface border-r border-edge flex-col justify-between p-4 z-30">
        <div className="space-y-6">
          <NavLink to="/" className="inline-flex items-center gap-2 px-2 text-base font-semibold text-ink">
            <TrainSimple size={18} weight="bold" className="text-brand" aria-hidden="true" />
            <span>BookMySpace</span>
          </NavLink>

          <nav aria-label="Primary navigation" className="space-y-1">
            {visible.map((item) => {
              const IconComp = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                      isActive ? 'bg-brand text-white' : 'text-muted hover:text-ink hover:bg-paper'
                    }`
                  }
                >
                  <IconComp size={18} weight="regular" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3">
          {user && (
            <div className="p-3 rounded-xl bg-paper border border-edge">
              <p className="text-sm font-semibold text-ink truncate">{user.name}</p>
              <p className="font-mono text-xs text-muted">{user.role.replace('_', ' ')}</p>
            </div>
          )}
          <button type="button" onClick={handleLogout} className="btn-secondary w-full justify-between">
            <span>Log out</span>
            <SignOut size={16} weight="regular" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper border-t border-edge p-2 grid gap-1"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, mobileItems.length)}, minmax(0, 1fr))` }}
      >
        {mobileItems.map((item) => {
          const IconComp = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg text-[11px] font-semibold ${
                  isActive ? 'bg-brand text-white' : 'text-muted'
                }`
              }
            >
              <IconComp size={18} weight="regular" aria-hidden="true" />
              <span className="truncate max-w-full">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Main Content */}
      <main id="app-main" className="md:ml-60 pb-24 md:pb-8 pt-4 px-4 sm:px-6 max-w-6xl mx-auto">
        <header className="bg-surface border border-edge rounded-2xl px-4 py-3 flex items-center justify-between gap-4 mb-6">
          <span className="text-base font-semibold text-ink capitalize">
            {location.pathname.split('/')[1] || 'Dashboard'}
          </span>
          <div className="flex items-center gap-3">
            <NavLink
              to="/notifications"
              className="relative w-9 h-9 rounded-lg bg-paper border border-edge inline-flex items-center justify-center text-ink"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell size={18} weight="regular" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-brand text-white font-mono text-[11px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  );
}
