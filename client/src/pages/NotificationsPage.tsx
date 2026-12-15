import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from '@phosphor-icons/react';
import { useNotifications } from '../context/NotificationContext';
import { formatIST } from '../utils/dateHelpers';

export function NotificationsPage() {
  const { notifications, unreadCount, markRead } = useNotifications();

  const handleMarkAllRead = () => {
    notifications.filter((n) => !n.isRead).forEach((n) => markRead(n._id));
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">Notifications</h1>
          <p className="text-sm text-muted mt-1">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={handleMarkAllRead} className="btn-secondary">
            <Check size={16} weight="bold" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="transit-card p-8 text-center text-sm text-muted">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`transit-card p-4 flex flex-wrap items-center justify-between gap-4 ${
                !n.isRead ? 'bg-surface' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell size={18} weight={n.isRead ? 'regular' : 'fill'} className="text-ink mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm text-ink">{n.message}</p>
                  <p className="font-mono text-xs text-muted mt-1">{formatIST(n.createdAt)}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {n.bookingId && (
                  <Link to={`/bookings/${n.bookingId}`} className="btn-secondary">
                    Open
                  </Link>
                )}
                {!n.isRead && (
                  <button type="button" onClick={() => markRead(n._id)} className="btn-secondary">
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
