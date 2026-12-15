import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { venuesApi } from '../../api/venues.api';
import { Booking, Venue } from '../../types';
import { getTodayIST } from '../../utils/dateHelpers';
import { computeLiveVenueStatus, LiveVenueState, LiveVenueStatus } from '../../utils/availabilityHelpers';
import { SkeletonBox } from '../ui/Spinner';

interface VenueWithStatus {
  venue: Venue;
  live: LiveVenueStatus;
}

const STATE_STYLES: Record<
  LiveVenueState,
  { fill: string; stroke: string; badgeBg: string; badgeText: string; dot: string }
> = {
  FREE: {
    fill: '#ECFDF5',
    stroke: '#0F7B53',
    badgeBg: 'bg-emerald-50 border-emerald-300',
    badgeText: 'text-emerald-900',
    dot: 'bg-emerald-600',
  },
  PENDING: {
    fill: '#FFFBEB',
    stroke: '#B45309',
    badgeBg: 'bg-amber-50 border-amber-300',
    badgeText: 'text-amber-900',
    dot: 'bg-amber-600',
  },
  BOOKED: {
    fill: '#EFF6FF',
    stroke: '#1D4ED8',
    badgeBg: 'bg-sky-50 border-sky-300',
    badgeText: 'text-sky-900',
    dot: 'bg-sky-700',
  },
  CLOSED: {
    fill: '#F3EDE2',
    stroke: '#7D7888',
    badgeBg: 'bg-paper-100 border-paper-300',
    badgeText: 'text-ink-700',
    dot: 'bg-ink-400',
  },
  INACTIVE: {
    fill: '#EFECE6',
    stroke: '#A39B8F',
    badgeBg: 'bg-paper-100 border-paper-300',
    badgeText: 'text-ink-500',
    dot: 'bg-ink-400',
  },
};

interface MapSlotCoord {
  match: (name: string) => boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  tag: string;
}

const MAP_SLOTS: MapSlotCoord[] = [
  { match: (n) => n.toLowerCase().includes('auditorium'), x: 52, y: 66, w: 250, h: 155, tag: 'BLOCK A · GROUND' },
  { match: (n) => n.toLowerCase().includes('seminar hall 1'), x: 350, y: 54, w: 210, h: 118, tag: 'BLOCK B · 1ST FL' },
  { match: (n) => n.toLowerCase().includes('seminar hall 2'), x: 350, y: 274, w: 210, h: 118, tag: 'BLOCK B · 2ND FL' },
  { match: (n) => n.toLowerCase().includes('conference'), x: 608, y: 156, w: 218, h: 146, tag: 'ADMIN · 3RD FL' },
];

export function CampusMap() {
  const navigate = useNavigate();
  const [items, setItems] = useState<VenueWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const today = getTodayIST();
    setLoading(true);
    venuesApi
      .list()
      .then(async (res) => {
        const venues = res.data;
        const availabilities = await Promise.all(
          venues.map((v) =>
            venuesApi
              .availability(v._id, today)
              .then((r) => r.data)
              .catch(() => [] as Booking[])
          )
        );
        if (!mounted) return;
        const combined = venues.map((v, idx) => ({
          venue: v,
          live: computeLiveVenueStatus(v, availabilities[idx]),
        }));
        setItems(combined);
        if (combined.length > 0) setActiveId(combined[0].venue._id);
      })
      .catch(() => {
        if (mounted) setError('Unable to load live campus map right now.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="card p-5 space-y-4">
        <SkeletonBox className="h-7 w-56" />
        <SkeletonBox className="h-72 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-6 border-red-200 bg-red-50/50 text-sm text-red-800">
        {error}
      </div>
    );
  }

  // Assign first 4 matching map buildings; any extra go into annex list
  const placedIds = new Set<string>();
  const placedSlots = MAP_SLOTS.map((slot) => {
    const found = items.find((it) => !placedIds.has(it.venue._id) && slot.match(it.venue.name));
    if (found) placedIds.add(found.venue._id);
    return { slot, item: found || null };
  });
  const focusedItem = items.find((it) => it.venue._id === activeId) || items[0] || null;

  return (
    <section aria-labelledby="campus-map-heading" className="card p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-crest-600">
            Interactive Campus Quad
          </p>
          <h2 id="campus-map-heading" className="section-title text-xl mt-0.5">
            Live Campus Venue Map
          </h2>
          <p className="text-xs sm:text-sm text-ink-500 mt-0.5">
            Hover or focus any building to inspect live status and next free IST slot; click to open its schedule.
          </p>
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            { label: 'Available', cls: 'bg-emerald-50 text-emerald-900 border-emerald-300', dot: 'bg-emerald-600' },
            { label: 'Pending', cls: 'bg-amber-50 text-amber-900 border-amber-300', dot: 'bg-amber-600' },
            { label: 'Booked', cls: 'bg-sky-50 text-sky-900 border-sky-300', dot: 'bg-sky-700' },
            { label: 'Closed / Off', cls: 'bg-paper-100 text-ink-700 border-paper-300', dot: 'bg-ink-400' },
          ].map((l) => (
            <span key={l.label} className={`badge ${l.cls}`}>
              <span className={`w-2 h-2 rounded-full ${l.dot}`} aria-hidden="true" />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* SVG Schematic Map */}
        <div className="lg:col-span-8 rounded-2xl border border-paper-200 bg-[#F7F2E9] p-3 overflow-hidden relative">
          <svg
            viewBox="0 0 880 440"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Campus schematic map showing Main Auditorium, Seminar Hall 1, Seminar Hall 2, and Conference Hall"
          >
            {/* Subtle architectural blueprint grid */}
            <defs>
              <pattern id="campus-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#E5DCCB" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="880" height="440" rx="14" fill="url(#campus-grid)" />

            {/* Campus Walkways */}
            <path
              d="M 180 225 L 180 330 L 350 330 M 302 145 L 350 115 M 455 172 L 455 274 M 560 115 L 660 115 L 660 156 M 560 330 L 660 330 L 660 302"
              fill="none"
              stroke="#CDBEAA"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 180 225 L 180 330 L 350 330 M 302 145 L 350 115 M 455 172 L 455 274 M 560 115 L 660 115 L 660 156 M 560 330 L 660 330 L 660 302"
              fill="none"
              stroke="#FAF7F2"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />

            {/* Central Quad Lawn & Fountain */}
            <rect x="375" y="192" width="160" height="62" rx="31" fill="#E8EFE4" stroke="#B7C9AE" strokeWidth="1.5" />
            <circle cx="455" cy="223" r="14" fill="#DCE8F2" stroke="#85A7C4" strokeWidth="1.5" />
            <text x="455" y="227" textAnchor="middle" fontSize="9" fontWeight="700" fill="#465C43" fontFamily="Plus Jakarta Sans, sans-serif">
              QUAD
            </text>

            {/* Decorative Campus North Compass */}
            <g transform="translate(825, 44)">
              <circle cx="0" cy="0" r="18" fill="#FFFFFF" stroke="#D4C7B4" strokeWidth="1.2" />
              <path d="M0,-12 L4,3 L0,0 L-4,3 Z" fill="#8B1E2D" />
              <text x="0" y="13" textAnchor="middle" fontSize="8" fontWeight="700" fill="#5C5866">N</text>
            </g>

            {/* Building Shapes */}
            {placedSlots.map(({ slot, item }) => {
              if (!item) return null;
              const style = STATE_STYLES[item.live.state];
              const isSelected = activeId === item.venue._id;

              return (
                <g
                  key={item.venue._id}
                  tabIndex={0}
                  role="button"
                  aria-label={`${item.venue.name}, ${item.venue.capacity} seats, ${item.live.label}, next free ${item.live.nextFreeSlot}`}
                  onMouseEnter={() => setActiveId(item.venue._id)}
                  onFocus={() => setActiveId(item.venue._id)}
                  onClick={() => navigate(`/venues/${item.venue._id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(`/venues/${item.venue._id}`);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {/* Soft building shadow */}
                  <rect
                    x={slot.x + 4}
                    y={slot.y + 5}
                    width={slot.w}
                    height={slot.h}
                    rx="14"
                    fill="rgba(27, 26, 30, 0.08)"
                  />
                  {/* Building footprint */}
                  <rect
                    x={slot.x}
                    y={slot.y}
                    width={slot.w}
                    height={slot.h}
                    rx="14"
                    fill={style.fill}
                    stroke={isSelected ? '#8B1E2D' : style.stroke}
                    strokeWidth={isSelected ? 3 : 2}
                  />
                  {/* Architectural roof accent bar */}
                  <rect
                    x={slot.x + 12}
                    y={slot.y + 12}
                    width={slot.w - 24}
                    height="6"
                    rx="3"
                    fill={style.stroke}
                    opacity="0.25"
                  />
                  {/* Block tag */}
                  <text
                    x={slot.x + 16}
                    y={slot.y + 36}
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="0.8"
                    fill="#5C5866"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {slot.tag}
                  </text>
                  {/* Venue Name */}
                  <text
                    x={slot.x + 16}
                    y={slot.y + 62}
                    fontSize="17"
                    fontWeight="700"
                    fill="#1B1A1E"
                    fontFamily="Fraunces, Georgia, serif"
                  >
                    {item.venue.name}
                  </text>
                  {/* Capacity */}
                  <text
                    x={slot.x + 16}
                    y={slot.y + 84}
                    fontSize="12"
                    fontWeight="600"
                    fill="#3D3B44"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    Capacity: {item.venue.capacity} seats
                  </text>
                  {/* Status pill inside building */}
                  <rect
                    x={slot.x + 16}
                    y={slot.y + slot.h - 40}
                    width={slot.w - 32}
                    height="26"
                    rx="13"
                    fill="#FFFFFF"
                    stroke={style.stroke}
                    strokeWidth="1.2"
                  />
                  <circle cx={slot.x + 30} cy={slot.y + slot.h - 27} r="4.5" fill={style.stroke} />
                  <text
                    x={slot.x + 41}
                    y={slot.y + slot.h - 23}
                    fontSize="11.5"
                    fontWeight="700"
                    fill="#1B1A1E"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {item.live.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Live Inspector Panel */}
        <div className="lg:col-span-4 flex flex-col justify-between card-inset p-4 sm:p-5 space-y-4">
          {focusedItem ? (
            <>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-ink-400">
                      Selected Venue
                    </p>
                    <h3 className="text-xl font-serif font-semibold text-ink-900 mt-0.5">
                      {focusedItem.venue.name}
                    </h3>
                    <p className="text-xs text-ink-500 mt-0.5">{focusedItem.venue.location}</p>
                  </div>
                  <span
                    className={`badge shrink-0 ${STATE_STYLES[focusedItem.live.state].badgeBg} ${STATE_STYLES[focusedItem.live.state].badgeText}`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${STATE_STYLES[focusedItem.live.state].dot}`}
                      aria-hidden="true"
                    />
                    {focusedItem.live.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="bg-white rounded-xl border border-paper-200 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Capacity</p>
                    <p className="text-base font-bold text-ink-900 mt-0.5">
                      {focusedItem.venue.capacity} seats
                    </p>
                  </div>
                  <div className="bg-white rounded-xl border border-paper-200 p-3">
                    <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">Hours (IST)</p>
                    <p className="text-sm font-mono font-semibold text-ink-900 mt-1">
                      {focusedItem.venue.operatingHours.open}–{focusedItem.venue.operatingHours.close}
                    </p>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-paper-200 p-3">
                  <p className="text-[11px] uppercase tracking-wider text-ink-400 font-semibold">
                    Next Free Slot Today
                  </p>
                  <p className="text-sm font-semibold text-emerald-800 mt-0.5 font-mono">
                    {focusedItem.live.nextFreeSlot}
                  </p>
                  {focusedItem.live.currentBooking && (
                    <p className="text-xs text-ink-500 mt-1">
                      Current: <span className="font-medium text-ink-800">{focusedItem.live.currentBooking.eventName}</span>
                    </p>
                  )}
                </div>

                {focusedItem.venue.facilities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {focusedItem.venue.facilities.map((f) => (
                      <span
                        key={f}
                        className="px-2 py-0.5 bg-white border border-paper-200 rounded-md text-[11px] font-medium text-ink-700"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-paper-200">
                <Link
                  to={`/venues/${focusedItem.venue._id}`}
                  className="btn-primary flex-1 text-center text-xs py-2.5"
                >
                  Open Schedule
                </Link>
                <Link
                  to={`/panel/${focusedItem.venue._id}`}
                  className="btn-secondary text-xs py-2.5 px-3"
                >
                  Door Panel
                </Link>
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-500">No campus venues available yet.</p>
          )}
        </div>
      </div>

      {/* Quick tap list (especially handy on 375px mobile & extra admin-added venues) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
        {items.map(({ venue, live }) => {
          const st = STATE_STYLES[live.state];
          const selected = activeId === venue._id;
          return (
            <button
              key={venue._id}
              type="button"
              onClick={() => {
                setActiveId(venue._id);
              }}
              onDoubleClick={() => navigate(`/venues/${venue._id}`)}
              className={`text-left p-3 rounded-xl border transition-all ${
                selected
                  ? 'bg-crest-50/70 border-crest-600 shadow-sm'
                  : 'bg-white border-paper-200 hover:border-paper-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink-900 truncate">{venue.name}</span>
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between text-xs text-ink-500 mt-1">
                <span>{venue.capacity} seats</span>
                <span className="font-mono text-[11px]">{live.nextFreeSlot}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
