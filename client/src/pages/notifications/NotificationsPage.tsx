import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatIST } from '../../utils/dateHelpers';

export function NotificationsPage() {
  const { notifications, unreadCount, markRead, refresh } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Activity Feed · Auto-syncs every 30s
          </p>
          <h1 className="page-title mt-0.5">Notifications</h1>
          <p className="text-ink-500 text-sm mt-1">
            {unreadCount > 0 ? `${unreadCount} unread notification(s)` : 'All notifications read'}
          </p>
        </div>
        <button type="button" onClick={refresh} className="btn-secondary text-xs">
          Refresh
        </button>
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon="🔔"
          title="No notifications yet"
          description="Updates on booking submissions, approvals, and rejections will appear here."
        />
      ) : (
        <div className="card divide-y divide-paper-200 overflow-hidden">
          {notifications.map((n) => (
            <button
              key={n._id}
              type="button"
              onClick={() => {
                if (!n.isRead) markRead(n._id);
                navigate(`/bookings/${n.bookingId}`);
              }}
              className={`w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-paper-50 transition-colors ${
                !n.isRead ? 'bg-crest-50/50' : 'bg-white'
              }`}
            >
              <div>
                <p className={`text-sm leading-snug ${!n.isRead ? 'text-ink-900 font-semibold' : 'text-ink-700'}`}>
                  {n.message}
                </p>
                <p className="text-xs font-mono text-ink-400 mt-1">{formatIST(n.createdAt)}</p>
              </div>
              {!n.isRead && (
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-crest-600 text-white text-[10px] font-bold">
                  New
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
