import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../../api/bookings.api';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/ui/Badge';
import { CardSkeletonGrid } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatIST } from '../../utils/dateHelpers';
import { STATUS_LABELS } from '../../utils/statusHelpers';
import toast from 'react-hot-toast';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('ALL');

  const fetchBookings = () => {
    setLoading(true);
    bookingsApi
      .mine()
      .then((res) => setBookings(res.data))
      .catch(() => toast.error('Failed to load bookings'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (id: string, name: string) => {
    if (!confirm(`Cancel booking "${name}"? Its time slot will be released.`)) return;
    try {
      await bookingsApi.cancel(id);
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    }
  };

  const filters = [
    'ALL',
    'PENDING_HOD',
    'PENDING_PRINCIPAL',
    'PENDING_INCHARGE',
    'CONFIRMED',
    'REJECTED',
    'CANCELLED',
  ] as const;

  const filtered = filter === 'ALL' ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            Organizer Ledger
          </p>
          <h1 className="page-title mt-0.5">My Bookings</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/board" className="btn-secondary">Day Board</Link>
          <Link to="/bookings/new" className="btn-primary">+ New Booking</Link>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap">
        {filters.map((f) => {
          const count = f === 'ALL' ? bookings.length : bookings.filter((b) => b.status === f).length;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                filter === f
                  ? 'bg-crest-600 text-white border-crest-700'
                  : 'bg-white text-ink-700 border-paper-300 hover:bg-paper-100'
              }`}
            >
              {f === 'ALL' ? 'All' : STATUS_LABELS[f]} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <CardSkeletonGrid count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No bookings in this category"
          description="Switch filter above or create a new venue request."
          action={<Link to="/bookings/new" className="btn-primary">Create Booking</Link>}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => (
            <article key={booking._id} className="card p-5 hover:border-paper-300 transition-all">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      to={`/bookings/${booking._id}`}
                      className="text-lg font-serif font-semibold text-ink-900 hover:text-crest-600 transition-colors"
                    >
                      {booking.eventName}
                    </Link>
                    <StatusBadge status={booking.status} />
                  </div>
                  <p className="text-sm font-medium text-ink-700">
                    {typeof booking.venueId === 'object' ? (booking.venueId as any).name : ''} · {booking.eventType} · {booking.expectedParticipants} participants
                  </p>
                  <p className="text-xs font-mono text-ink-500">
                    {formatIST(booking.startDateTime)} → {formatIST(booking.endDateTime)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link to={`/bookings/${booking._id}`} className="btn-secondary text-xs px-3.5 py-2">
                    Track Journey
                  </Link>
                  {booking.status === 'REJECTED' && (
                    <Link to={`/bookings/new?resubmit=${booking._id}`} className="btn-primary text-xs px-3.5 py-2">
                      Resubmit
                    </Link>
                  )}
                  {['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(booking.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancel(booking._id, booking.eventName)}
                      className="text-xs font-semibold text-red-700 hover:bg-red-50 px-3 py-2 rounded-xl border border-red-200 transition-colors"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
