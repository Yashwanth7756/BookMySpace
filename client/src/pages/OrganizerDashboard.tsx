import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { bookingsApi } from '../api/bookings.api';
import { Booking } from '../types';
import { Ticket } from '../components/transit/Ticket';
import { RouteLine } from '../components/transit/RouteLine';
import { formatIST } from '../utils/dateHelpers';
import { STATUS_LABELS } from '../utils/statusHelpers';
import { getTransitLine, TransitStatusTone } from '../utils/transitLines';

function toTone(status: Booking['status']): TransitStatusTone {
  if (status === 'CONFIRMED') return 'Confirmed';
  if (status === 'REJECTED') return 'Rejected';
  if (status === 'CANCELLED') return 'Cancelled';
  return 'Pending';
}

export function OrganizerDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookingsApi
      .mine()
      .then((res) => setBookings(res.data))
      .finally(() => setLoading(false));
  }, []);

  const nextBooking = bookings.find((b) =>
    ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE', 'CONFIRMED'].includes(b.status)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-muted">{user?.department || 'Campus'} organizer</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
        </div>
        <Link to="/bookings/new" className="btn-primary">
          <Plus size={16} weight="bold" aria-hidden="true" />
          <span>New booking</span>
        </Link>
      </div>

      {loading ? (
        <div className="h-56 rounded-3xl bg-surface border border-edge animate-pulse" />
      ) : nextBooking ? (
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-wider text-muted">Active booking</p>
          <Ticket
            venueName={typeof nextBooking.venueId === 'object' ? nextBooking.venueId.name : 'Venue'}
            eventName={nextBooking.eventName}
            dateLabel={formatIST(nextBooking.startDateTime).slice(0, 11)}
            timeLabel={formatIST(nextBooking.startDateTime)}
            statusLabel={STATUS_LABELS[nextBooking.status]}
            statusTone={toTone(nextBooking.status)}
          >
            <RouteLine
              status={nextBooking.status}
              lineColor={
                getTransitLine(
                  typeof nextBooking.venueId === 'object' ? nextBooking.venueId.name : 'Venue'
                ).hex
              }
            />
            <div className="pt-2">
              <Link to={`/bookings/${nextBooking._id}`} className="btn-secondary">
                Open ticket details
              </Link>
            </div>
          </Ticket>
        </div>
      ) : (
        <div className="transit-card p-8 text-center space-y-3">
          <h2 className="text-lg font-semibold text-ink">No bookings yet</h2>
          <p className="text-sm text-muted">Pick a venue to make your first request.</p>
          <div>
            <Link to="/bookings/new" className="btn-primary">New booking</Link>
          </div>
        </div>
      )}
    </div>
  );
}
