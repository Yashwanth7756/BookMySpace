import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { venuesApi } from '../../api/venues.api';
import { Venue, Booking } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { SkeletonBox } from '../../components/ui/Spinner';
import { StatusBadge } from '../../components/ui/Badge';
import { AvailabilityGrid } from '../../components/venue/AvailabilityGrid';
import { formatTimeIST, getTodayIST } from '../../utils/dateHelpers';
import { VenuePhotoBanner } from '../../components/ui/VenuePhotoBanner';
import toast from 'react-hot-toast';

export function VenueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [venue, setVenue] = useState<Venue | null>(null);
  const [date, setDate] = useState(getTodayIST());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingVenue, setLoadingVenue] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoadingVenue(true);
    venuesApi
      .get(id)
      .then((res) => setVenue(res.data))
      .catch(() => toast.error('Venue not found'))
      .finally(() => setLoadingVenue(false));
  }, [id]);

  useEffect(() => {
    if (!id || !date) return;
    setLoadingSlots(true);
    venuesApi
      .availability(id, date)
      .then((res) => setBookings(res.data))
      .catch(() => toast.error('Failed to load availability'))
      .finally(() => setLoadingSlots(false));
  }, [id, date]);

  if (loadingVenue) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <SkeletonBox className="h-44 w-full" />
        <SkeletonBox className="h-64 w-full" />
      </div>
    );
  }
  if (!venue) return <div className="text-center py-20 text-ink-500">Venue not found</div>;

  const incharge = typeof venue.inchargeId === 'object' ? venue.inchargeId : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <button type="button" onClick={() => navigate(-1)} className="text-ink-500 hover:text-ink-900 text-sm font-semibold">
        ← Back
      </button>

      <div className="card p-6">
        <VenuePhotoBanner venueName={venue.name} className="h-52 sm:h-64 mb-5" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="page-title">{venue.name}</h1>
              <span
                className={`badge ${
                  venue.isActive
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    : 'bg-paper-100 text-ink-500 border-paper-300'
                }`}
              >
                {venue.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-ink-500 mt-1 text-sm">{venue.location}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/panel/${venue._id}`} className="btn-secondary">
              Door Panel Display
            </Link>
            {user?.role === 'ORGANIZER' && venue.isActive && (
              <Link to={`/bookings/new?venueId=${venue._id}&date=${date}`} className="btn-primary">
                Book This Venue
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          <div className="card-inset p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Capacity</p>
            <p className="text-base font-bold text-ink-900 mt-0.5">{venue.capacity} people</p>
          </div>
          <div className="card-inset p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Operating Hours (IST)</p>
            <p className="text-base font-mono font-semibold text-ink-900 mt-0.5">
              {venue.operatingHours.open} – {venue.operatingHours.close}
            </p>
          </div>
          <div className="card-inset p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Venue In-charge</p>
            <p className="text-base font-semibold text-ink-900 mt-0.5">
              {incharge ? incharge.name : 'Assigned'}
            </p>
          </div>
        </div>

        {venue.facilities.length > 0 && (
          <div className="mt-4">
            <p className="label">Facilities</p>
            <div className="flex flex-wrap gap-2">
              {venue.facilities.map((f) => (
                <span key={f} className="px-3 py-1 bg-paper-50 border border-paper-200 rounded-lg text-xs font-medium text-ink-800">
                  {f}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Daily Availability */}
      <div className="card p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="section-title text-xl">Daily Availability (IST)</h2>
            <p className="text-xs text-ink-500 mt-0.5">
              {user?.role === 'ORGANIZER'
                ? 'Click any green slot to jump straight into a pre-filled booking request.'
                : 'Select a date to inspect available, pending, and booked time slots.'}
            </p>
          </div>
          <input
            type="date"
            aria-label="Availability date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input w-auto font-mono text-xs"
          />
        </div>

        {loadingSlots ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonBox key={i} className="h-16" />
            ))}
          </div>
        ) : (
          <AvailabilityGrid
            venue={venue}
            date={date}
            bookings={bookings}
            onSelectSlot={
              user?.role === 'ORGANIZER' && venue.isActive
                ? (s, e) => navigate(`/bookings/new?venueId=${venue._id}&date=${date}&start=${s}&end=${e}`)
                : undefined
            }
          />
        )}

        {bookings.length > 0 && (
          <div className="pt-4 border-t border-paper-200 space-y-2">
            <h3 className="text-sm font-serif font-semibold text-ink-900">
              Active Reservations on {date}
            </h3>
            {bookings.map((b) => (
              <div
                key={b._id}
                className="flex flex-wrap items-center justify-between gap-2 bg-paper-50 border border-paper-200 rounded-xl px-3.5 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold text-ink-900">{b.eventName}</span>
                  <span className="text-ink-500 font-mono text-xs ml-2">
                    ({formatTimeIST(b.startDateTime)}–{formatTimeIST(b.endDateTime)})
                  </span>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
