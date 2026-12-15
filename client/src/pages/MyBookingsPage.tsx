import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from '@phosphor-icons/react';
import { bookingsApi } from '../api/bookings.api';
import { Booking } from '../types';
import { Ticket } from '../components/transit/Ticket';
import { formatIST } from '../utils/dateHelpers';
import { STATUS_LABELS } from '../utils/statusHelpers';
import { TransitStatusTone } from '../utils/transitLines';

type TabKey = 'ALL' | 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

function toTone(status: Booking['status']): TransitStatusTone {
  if (status === 'CONFIRMED') return 'Confirmed';
  if (status === 'REJECTED') return 'Rejected';
  if (status === 'CANCELLED') return 'Cancelled';
  return 'Pending';
}

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('ALL');

  useEffect(() => {
    bookingsApi
      .mine()
      .then((res) => setBookings(res.data))
      .finally(() => setLoading(false));
  }, []);

  const filtered = bookings.filter((b) => {
    if (tab === 'ALL') return true;
    if (tab === 'PENDING') return ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(b.status);
    return b.status === tab;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-semibold text-ink">My bookings</h1>
        <Link to="/bookings/new" className="btn-primary">
          <Plus size={16} weight="bold" aria-hidden="true" />
          <span>New booking</span>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED'] as TabKey[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border ${
              tab === k ? 'bg-brand text-white border-brand' : 'bg-surface text-muted border-edge'
            }`}
          >
            {k.charAt(0) + k.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-44 rounded-3xl bg-surface border border-edge animate-pulse" />
          <div className="h-44 rounded-3xl bg-surface border border-edge animate-pulse" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="transit-card p-8 text-center space-y-2">
          <p className="text-base font-semibold text-ink">No bookings in this view</p>
          <p className="text-sm text-muted">Pick a venue to submit a new request.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((b) => {
            const vName = typeof b.venueId === 'object' ? b.venueId.name : 'Venue';
            return (
              <Ticket
                key={b._id}
                venueName={vName}
                eventName={b.eventName}
                dateLabel={formatIST(b.startDateTime).slice(0, 11)}
                timeLabel={formatIST(b.startDateTime)}
                statusLabel={STATUS_LABELS[b.status]}
                statusTone={toTone(b.status)}
              >
                <div className="flex justify-end">
                  <Link to={`/bookings/${b._id}`} className="btn-secondary">
                    Open ticket
                  </Link>
                </div>
              </Ticket>
            );
          })}
        </div>
      )}
    </div>
  );
}
