import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { bookingsApi } from '../../api/bookings.api';
import { Booking } from '../../types';
import { StatusBadge } from '../../components/ui/Badge';
import { SkeletonBox } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { OnboardingBanner } from '../../components/ui/OnboardingBanner';
import { CampusMap } from '../../components/venue/CampusMap';
import { formatIST } from '../../utils/dateHelpers';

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

  const counts = {
    pending: bookings.filter((b) =>
      ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(b.status)
    ).length,
    confirmed: bookings.filter((b) => b.status === 'CONFIRMED').length,
    rejected: bookings.filter((b) => b.status === 'REJECTED').length,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <OnboardingBanner user={user} />

      {/* Welcome Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            {user?.department || 'Campus'} · Organizer
          </p>
          <h1 className="page-title mt-0.5">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/board" className="btn-secondary">
            Open Day Board
          </Link>
          <Link to="/bookings/new" className="btn-primary">
            + Request Venue
          </Link>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'In Approval Queue', value: counts.pending, tone: 'border-l-4 border-l-amber-500 text-amber-900' },
          { label: 'Confirmed Events', value: counts.confirmed, tone: 'border-l-4 border-l-sky-700 text-sky-900' },
          { label: 'Needs Revision (Rejected)', value: counts.rejected, tone: 'border-l-4 border-l-red-700 text-red-800' },
        ].map((stat) => (
          <div key={stat.label} className={`card p-5 ${stat.tone}`}>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">{stat.label}</p>
            <p className="text-3xl font-serif font-bold mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Signature Feature 1: Interactive Campus Map */}
      <CampusMap />

      {/* Recent Bookings */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-paper-200 bg-paper-50/70 flex items-center justify-between">
          <h2 className="section-title">Recent Booking Requests</h2>
          <Link to="/bookings/mine" className="text-xs font-semibold text-crest-700 hover:underline">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="p-5 space-y-3">
            <SkeletonBox className="h-14" />
            <SkeletonBox className="h-14" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon="📅"
              title="No bookings submitted yet"
              description="Click any building on the Campus Map above or open the Day Board to reserve a venue."
              action={<Link to="/bookings/new" className="btn-primary">Book a Venue</Link>}
            />
          </div>
        ) : (
          <div className="divide-y divide-paper-200">
            {bookings.slice(0, 5).map((booking) => (
              <Link
                key={booking._id}
                to={`/bookings/${booking._id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-paper-50 transition-colors group"
              >
                <div className="min-w-0">
                  <p className="font-serif font-semibold text-ink-900 group-hover:text-crest-600 transition-colors truncate">
                    {booking.eventName}
                  </p>
                  <p className="text-xs text-ink-500 mt-0.5">
                    {typeof booking.venueId === 'object' ? (booking.venueId as any).name : ''}
                    {' · '}
                    <span className="font-mono">{formatIST(booking.startDateTime)}</span>
                  </p>
                </div>
                <StatusBadge status={booking.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
