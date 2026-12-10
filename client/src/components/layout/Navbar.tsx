import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { RoleBadge } from '../ui/Badge';
import { formatIST } from '../../utils/dateHelpers';

export function Navbar({ onToggleSidebar }: { onToggleSidebar?: () => void }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markRead } = useNotifications();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setUserOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', keyHandler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', keyHandler);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-paper-200">
      <div className="h-full px-3 sm:px-6 flex items-center justify-between gap-2">
        {/* Left: Hamburger + College Crest */}
        <div className="flex items-center gap-2.5 min-w-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="md:hidden p-2 text-ink-700 hover:text-ink-900 hover:bg-paper-100 rounded-xl"
              aria-label="Toggle navigation menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}
          <Link to="/dashboard" className="flex items-center gap-2.5 group min-w-0">
            <div className="w-9 h-9 bg-crest-600 rounded-xl flex items-center justify-center shadow-sm shrink-0">
              <svg className="w-5 h-5 text-brass-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d="M4 5h16v8c0 5.5-8 9-8 9s-8-3.5-8-9V5z" />
                <path d="M9 10h6M12 7v6" strokeLinecap="round" />
              </svg>
            </div>
            <div className="min-w-0">
              <span className="font-serif font-bold text-lg text-ink-900 group-hover:text-crest-600 transition-colors block leading-none truncate">
                BookMySpace
              </span>
              <span className="text-[10px] uppercase tracking-widest text-ink-400 font-semibold hidden sm:block mt-0.5">
                Campus Venue Ledger
              </span>
            </div>
          </Link>
        </div>

        {/* Right: Role Pill, Notifications, User */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {user && (
            <div className="hidden sm:block">
              <RoleBadge role={user.role} />
            </div>
          )}

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              id="notif-bell"
              type="button"
              aria-label={`Notifications (${unreadCount} unread)`}
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((o) => !o)}
              className="relative p-2 text-ink-700 hover:text-crest-600 hover:bg-paper-100 rounded-xl transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-crest-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-1.5rem)] card shadow-paper-lg animate-slide-up overflow-hidden">
                <div className="px-4 py-3 border-b border-paper-200 bg-paper-50 flex items-center justify-between">
                  <span className="font-serif font-semibold text-sm text-ink-900">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="text-xs font-semibold text-crest-700">{unreadCount} unread</span>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-paper-100">
                  {notifications.length === 0 ? (
                    <p className="p-5 text-sm text-ink-500 text-center">No notifications yet</p>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <button
                        key={n._id}
                        type="button"
                        onClick={() => {
                          markRead(n._id);
                          navigate(`/bookings/${n.bookingId}`);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-paper-50 transition-colors ${
                          !n.isRead ? 'bg-crest-50/60' : 'bg-white'
                        }`}
                      >
                        <p className={`text-sm leading-snug ${!n.isRead ? 'text-ink-900 font-medium' : 'text-ink-500'}`}>
                          {n.message}
                        </p>
                        <p className="text-[11px] text-ink-400 mt-1">{formatIST(n.createdAt)}</p>
                      </button>
                    ))
                  )}
                </div>
                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  className="block text-center py-2.5 text-xs font-semibold text-crest-700 hover:text-crest-800 border-t border-paper-200 bg-paper-50"
                >
                  View all notifications
                </Link>
              </div>
            )}
          </div>

          {/* User menu */}
          <div className="relative" ref={userRef}>
            <button
              id="user-menu"
              type="button"
              aria-expanded={userOpen}
              onClick={() => setUserOpen((o) => !o)}
              className="flex items-center gap-2 px-2 sm:px-2.5 py-1.5 hover:bg-paper-100 rounded-xl transition-colors border border-transparent hover:border-paper-200"
            >
              <div className="w-8 h-8 bg-paper-100 border border-paper-300 rounded-full flex items-center justify-center shrink-0">
                <span className="text-xs font-serif font-bold text-crest-700">
                  {user?.name?.[0] || 'U'}
                </span>
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-sm font-semibold text-ink-900 leading-none">{user?.name}</p>
                <p className="text-[11px] text-ink-500 mt-0.5">{user?.department || user?.role}</p>
              </div>
            </button>

            {userOpen && (
              <div className="absolute right-0 top-12 w-60 card shadow-paper-lg animate-slide-up overflow-hidden">
                <div className="px-4 py-3 border-b border-paper-200 bg-paper-50">
                  <p className="font-semibold text-ink-900 text-sm">{user?.name}</p>
                  <p className="text-xs text-ink-500 truncate">{user?.email}</p>
                  <div className="mt-2">
                    <RoleBadge role={user?.role || ''} />
                  </div>
                </div>
                <button
                  id="logout-btn"
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 transition-colors"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
