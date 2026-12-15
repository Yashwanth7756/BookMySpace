import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { venuesApi } from '../api/venues.api';
import { Venue, Booking } from '../types';
import { useAuth } from '../context/AuthContext';
import { getTodayIST } from '../utils/dateHelpers';
import { computeLiveVenueStatus } from '../utils/availabilityHelpers';
import { getTransitLine, getStatusPillClasses, TransitStatusTone } from '../utils/transitLines';
import { getVenuePhoto } from '../utils/venuePhotos';
import { TimeStrip } from '../components/transit/TimeStrip';

export function VenuesPage() {
  const { user } = useAuth();
  const [venues, setVenues] = useState<Venue[]>([]);
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, Booking[]>>({});
  const [selectedId, setSelectedId] = useState<string>('');
  const [date, setDate] = useState(getTodayIST());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    venuesApi
      .list()
      .then(async (res) => {
        setVenues(res.data);
        if (res.data.length > 0 && !selectedId) setSelectedId(res.data[0]._id);
        const entries = await Promise.all(
          res.data.map((v) =>
            venuesApi
              .availability(v._id, date)
              .then((r) => [v._id, r.data] as const)
              .catch(() => [v._id, [] as Booking[]] as const)
          )
        );
        setAvailabilityMap(Object.fromEntries(entries));
      })
      .finally(() => setLoading(false));
  }, [date]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-44 rounded-3xl bg-surface border border-edge animate-pulse" />
        <div className="h-44 rounded-3xl bg-surface border border-edge animate-pulse" />
      </div>
    );
  }

  const activeVenue = venues.find((v) => v._id === selectedId) || venues[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">Campus venues</h1>
          <p className="text-sm text-muted mt-1">Select a venue line to inspect its 08:00 to 22:00 IST TimeStrip.</p>
        </div>
        <input
          type="date"
          aria-label="Availability date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 bg-surface border border-edge rounded-lg font-mono text-sm text-ink"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {venues.map((v, idx) => {
          const line = getTransitLine(v.name, idx);
          const live = computeLiveVenueStatus(v, availabilityMap[v._id] || []);
          const tone: TransitStatusTone =
            live.state === 'FREE' ? 'Available' : live.state === 'PENDING' ? 'Pending' : 'Booked';
          const isSelected = activeVenue?._id === v._id;
          const photo = getVenuePhoto(v.name);

          return (
            <article
              key={v._id}
              onClick={() => setSelectedId(v._id)}
              className={`transit-card overflow-hidden cursor-pointer transition-all ${
                isSelected ? 'ring-2 ring-brand ring-offset-2 ring-offset-paper' : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="relative h-36 w-full bg-surface border-b-2 border-edge overflow-hidden">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <span
                  className="absolute top-3 left-3 px-2.5 py-1 rounded-lg font-mono text-xs font-semibold border-2 border-ink shadow-transit-sm"
                  style={{ backgroundColor: line.hex, color: line.textColor }}
                >
                  {line.code}
                </span>
                <span
                  className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold border-2 ${getStatusPillClasses(tone)}`}
                >
                  {tone}
                </span>
              </div>

              <div className="p-5 space-y-3">
                <div>
                  <h2 className="text-lg font-display font-bold text-ink">{v.name}</h2>
                  <p className="text-xs font-mono text-muted mt-0.5">{v.location} · {v.capacity} seats</p>
                </div>

                {v.facilities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {v.facilities.map((f) => (
                      <span key={f} className="px-2.5 py-0.5 rounded-full bg-surface border border-edge text-xs font-mono text-muted">
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {activeVenue && (
        <section className="transit-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">{activeVenue.name} · Day schedule</h2>
              <p className="font-mono text-xs text-muted">
                {date} · {activeVenue.operatingHours.open} to {activeVenue.operatingHours.close} IST
              </p>
            </div>
            {user?.role === 'ORGANIZER' && activeVenue.isActive && (
              <Link to={`/bookings/new?venueId=${activeVenue._id}&date=${date}`} className="btn-primary">
                <span>Book this hall</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </Link>
            )}
          </div>
          <TimeStrip date={date} bookings={availabilityMap[activeVenue._id] || []} />
        </section>
      )}
    </div>
  );
}
