import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { RoleBadge } from '../ui/Badge';

interface NavItem {
  label: string;
  path: string;
  icon: string;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Campus Home', path: '/dashboard', icon: '🗺️', roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
  { label: 'Approval Queue', path: '/approvals', icon: '✍️', roles: ['HOD', 'PRINCIPAL', 'VENUE_INCHARGE'] },
  { label: 'Venue Day Board', path: '/board', icon: '🗓️', roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
  { label: 'Campus Venues', path: '/venues', icon: '🏛️', roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
  { label: 'Book a Venue', path: '/bookings/new', icon: '📝', roles: ['ORGANIZER'] },
  { label: 'My Bookings', path: '/bookings/mine', icon: '📋', roles: ['ORGANIZER'] },
  { label: 'Manage Users', path: '/admin/users', icon: '👥', roles: ['ADMIN'] },
  { label: 'Registry Stats', path: '/admin/stats', icon: '📊', roles: ['ADMIN'] },
  { label: 'Notifications', path: '/notifications', icon: '🔔', roles: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'] },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuth();
  const visible = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 top-16 bg-ink-900/40 z-30 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary navigation"
        className={`fixed left-0 top-16 bottom-0 w-60 bg-paper-100/95 backdrop-blur-sm border-r border-paper-200 flex flex-col justify-between overflow-y-auto z-30 transform transition-transform duration-200 ${
          open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <nav className="p-3 space-y-1">
          {visible.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-crest-600 text-white shadow-sm'
                    : 'text-ink-700 hover:text-ink-900 hover:bg-white/80'
                }`
              }
            >
              <span className="text-base" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="p-4 m-3 rounded-xl bg-white border border-paper-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                Signed in as
              </span>
              <RoleBadge role={user.role} />
            </div>
            <p className="text-sm font-semibold text-ink-900 truncate">{user.name}</p>
            {user.department && (
              <p className="text-xs text-ink-500 truncate">{user.department}</p>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
