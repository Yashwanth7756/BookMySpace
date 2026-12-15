import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { venuesApi } from '../../api/venues.api';
import { Venue, Booking } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { getTodayIST, minutesToHHMM, shiftDate, toMinutes } from '../../utils/dateHelpers';
import { SkeletonBox } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

const HOURS = Array.from({ length: 14 }, (_, i) => 8 + i); // 08:00 .. 21:00 (up to 22:00)

type CellState = 'AVAILABLE' | 'PENDING' | 'BOOKED' | 'CLOSED';

interface DragSelection {
  venueId: string;
  anchorHour: number;
  currentHour: number;
}

export function DayBoardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOrganizer = user?.role === 'ORGANIZER';

  const [date, setDate] = useState(getTodayIST());
  const [venues, setVenues] = useState<Venue[]>([]);
  const [bookingsByVenue, setBookingsByVenue] = useState<Record<string, Booking[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [drag, setDrag] = useState<DragSelection | null>(null);
  const [clashMsg, setClashMsg] = useState('');

  const loadBoard = useCallback((targetDate: string) => {
    setLoading(true);
    setError('');
    setClashMsg('');
    venuesApi
      .list()
      .then(async (res) => {
        const activeVenues = res.data.filter((v) => v.isActive);
        setVenues(activeVenues);
        const entries = await Promise.all(
          activeVenues.map((v) =>
            venuesApi
              .availability(v._id, targetDate)
              .then((r) => [v._id, r.data] as const)
              .catch(() => [v._id, [] as Booking[]] as const)
          )
        );
        setBookingsByVenue(Object.fromEntries(entries));
      })
      .catch(() => setError('Failed to load Venue Day Board.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadBoard(date);
  }, [date, loadBoard]);

  const getCellInfo = (venue: Venue, hour: number): { state: CellState; booking?: Booking } => {
    const openMin = toMinutes(venue.operatingHours.open);
    const closeMin = toMinutes(venue.operatingHours.close);
    const cellStartMin = hour * 60;
    const cellEndMin = (hour + 1) * 60;

    if (cellStartMin < openMin || cellEndMin > closeMin) {
      return { state: 'CLOSED' };
    }

    const slotStart = new Date(`${date}T${minutesToHHMM(cellStartMin)}:00+05:30`);
    const slotEnd = new Date(`${date}T${minutesToHHMM(cellEndMin)}:00+05:30`);
    const list = bookingsByVenue[venue._id] || [];
    const match = list.find((b) => {
      const bStart = new Date(b.startDateTime);
      const bEnd = new Date(b.endDateTime);
      return bStart < slotEnd && bEnd > slotStart;
    });

    if (!match) return { state: 'AVAILABLE' };
    return { state: match.status === 'CONFIRMED' ? 'BOOKED' : 'PENDING', booking: match };
  };

  const rangeHasClash = (venue: Venue, h1: number, h2: number): { clash: boolean; reason: string } => {
    const minH = Math.min(h1, h2);
    const maxH = Math.max(h1, h2);
    for (let h = minH; h <= maxH; h++) {
      const info = getCellInfo(venue, h);
      if (info.state !== 'AVAILABLE') {
        const label =
          info.state === 'CLOSED'
            ? `outside operating hours (${venue.operatingHours.open}–${venue.operatingHours.close} IST)`
            : `${info.state === 'BOOKED' ? 'confirmed' : 'pending'} (${info.booking?.eventName || 'reserved'})`;
        return {
          clash: true,
          reason: `Clash at ${minutesToHHMM(h * 60)}–${minutesToHHMM((h + 1) * 60)} in ${venue.name}: slot is ${label}. Drag across continuous green cells.`,
        };
      }
    }
    return { clash: false, reason: '' };
  };

  const finalizeSelection = useCallback(
    (sel: DragSelection) => {
      const venue = venues.find((v) => v._id === sel.venueId);
      if (!venue) return;
      const check = rangeHasClash(venue, sel.anchorHour, sel.currentHour);
      if (check.clash) {
        setClashMsg(check.reason);
        return;
      }
      const minH = Math.min(sel.anchorHour, sel.currentHour);
      const maxH = Math.max(sel.anchorHour, sel.currentHour);
      const start = minutesToHHMM(minH * 60);
      const end = minutesToHHMM((maxH + 1) * 60);

      if (isOrganizer) {
        navigate(`/bookings/new?venueId=${venue._id}&date=${date}&start=${start}&end=${end}`);
      } else {
        setClashMsg(
          `Selected ${start}–${end} IST in ${venue.name}. Sign in as an Organizer to submit bookings.`
        );
      }
    },
    [venues, bookingsByVenue, date, isOrganizer, navigate]
  );

  useEffect(() => {
    if (!drag) return;
    const handleMouseUp = () => {
      finalizeSelection(drag);
      setDrag(null);
    };
    window.addEventListener('pointerup', handleMouseUp);
    return () => window.removeEventListener('pointerup', handleMouseUp);
  }, [drag, finalizeSelection]);

  const handleCellPointerDown = (venue: Venue, hour: number) => {
    setClashMsg('');
    const info = getCellInfo(venue, hour);
    if (info.state !== 'AVAILABLE') {
      setClashMsg(
        `${venue.name} (${minutesToHHMM(hour * 60)}–${minutesToHHMM((hour + 1) * 60)}): ${
          info.state === 'CLOSED'
            ? `Venue closed (${venue.operatingHours.open}–${venue.operatingHours.close} IST).`
            : `Slot already ${info.state === 'BOOKED' ? 'confirmed' : 'pending approval'} for "${info.booking?.eventName}".`
        }`
      );
      return;
    }
    setDrag({ venueId: venue._id, anchorHour: hour, currentHour: hour });
  };

  const handleCellPointerEnter = (venue: Venue, hour: number) => {
    if (!drag || drag.venueId !== venue._id) return;
    const check = rangeHasClash(venue, drag.anchorHour, hour);
    if (check.clash) {
      setClashMsg(check.reason);
      return;
    }
    setClashMsg('');
    setDrag((prev) => (prev ? { ...prev, currentHour: hour } : null));
  };

  const isHourSelected = (venueId: string, hour: number) => {
    if (!drag || drag.venueId !== venueId) return false;
    const minH = Math.min(drag.anchorHour, drag.currentHour);
    const maxH = Math.max(drag.anchorHour, drag.currentHour);
    return hour >= minH && hour <= maxH;
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-widest text-crest-600 font-semibold">
            08:00 – 22:00 IST Schedule Matrix
          </p>
          <h1 className="page-title mt-0.5">Venue Day Board</h1>
          <p className="text-sm text-ink-500 mt-1">
            {isOrganizer
              ? 'Drag across green available hours on any venue row to pre-fill a booking.'
              : 'Inspect live venue occupancy across all campus halls for the selected date.'}
          </p>
        </div>

        {/* Date switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDate((d) => shiftDate(d, -1))}
            className="btn-secondary px-3 py-2 text-xs"
            aria-label="Previous day"
          >
            ← Prev
          </button>
          <input
            type="date"
            aria-label="Board date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="input w-auto py-2 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => setDate((d) => shiftDate(d, 1))}
            className="btn-secondary px-3 py-2 text-xs"
            aria-label="Next day"
          >
            Next →
          </button>
          <button
            type="button"
            onClick={() => setDate(getTodayIST())}
            className="btn-primary px-3 py-2 text-xs"
          >
            Today
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        <span className="badge bg-emerald-50 text-emerald-900 border-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
          Available (drag to book)
        </span>
        <span className="badge bg-amber-50 text-amber-900 border-amber-300">
          <span className="w-2 h-2 rounded-full bg-amber-600" aria-hidden="true" />
          Pending
        </span>
        <span className="badge bg-sky-50 text-sky-900 border-sky-300">
          <span className="w-2 h-2 rounded-full bg-sky-700" aria-hidden="true" />
          Booked / Confirmed
        </span>
        <span className="badge bg-paper-100 text-ink-500 border-paper-300">
          <span className="w-2 h-2 rounded-full bg-ink-400" aria-hidden="true" />
          Closed
        </span>
      </div>

      {/* Inline clash / hint message */}
      {clashMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-300 px-4 py-3 text-sm text-red-900 flex items-center justify-between gap-3"
        >
          <span>{clashMsg}</span>
          <button
            type="button"
            onClick={() => setClashMsg('')}
            className="text-xs font-semibold text-red-700 hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="card p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBox key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="card p-6 text-center text-red-700">{error}</div>
      ) : venues.length === 0 ? (
        <EmptyState icon="🏛️" title="No active venues" description="Ask an Admin to activate a campus venue." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto select-none">
            <table className="w-full min-w-[920px] border-collapse">
              <thead>
                <tr className="bg-paper-100 border-b border-paper-200">
                  <th className="sticky left-0 z-10 bg-paper-100 text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-500 w-52 border-r border-paper-200">
                    Venue
                  </th>
                  {HOURS.map((h) => (
                    <th
                      key={h}
                      className="px-1.5 py-3 text-center text-[11px] font-mono font-semibold text-ink-700 border-r border-paper-200 last:border-r-0"
                    >
                      {minutesToHHMM(h * 60)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-paper-200">
                {venues.map((venue) => (
                  <tr key={venue._id} className="hover:bg-paper-50/50">
                    <td className="sticky left-0 z-10 bg-white px-4 py-3 border-r border-paper-200">
                      <Link
                        to={`/venues/${venue._id}`}
                        className="font-serif font-semibold text-sm text-ink-900 hover:text-crest-600 block truncate"
                      >
                        {venue.name}
                      </Link>
                      <div className="flex items-center justify-between text-[11px] text-ink-500 mt-0.5">
                        <span>{venue.capacity} seats</span>
                        <Link to={`/panel/${venue._id}`} className="text-crest-600 hover:underline font-medium">
                          Panel
                        </Link>
                      </div>
                    </td>
                    {HOURS.map((h) => {
                      const info = getCellInfo(venue, h);
                      const selected = isHourSelected(venue._id, h);

                      const cellClass =
                        info.state === 'AVAILABLE'
                          ? selected
                            ? 'bg-crest-600 text-white border-crest-700'
                            : 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900'
                          : info.state === 'PENDING'
                          ? 'bg-amber-100/90 text-amber-900'
                          : info.state === 'BOOKED'
                          ? 'bg-sky-100/90 text-sky-950'
                          : 'bg-paper-100 text-ink-400';

                      const shortText =
                        info.state === 'AVAILABLE'
                          ? selected
                            ? 'Pick'
                            : 'Free'
                          : info.state === 'PENDING'
                          ? 'Pend'
                          : info.state === 'BOOKED'
                          ? 'Book'
                          : 'Off';

                      return (
                        <td
                          key={h}
                          className="p-1 border-r border-paper-200 last:border-r-0"
                        >
                          <button
                            type="button"
                            onPointerDown={() => handleCellPointerDown(venue, h)}
                            onPointerEnter={() => handleCellPointerEnter(venue, h)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                if (info.state === 'AVAILABLE') {
                                  finalizeSelection({
                                    venueId: venue._id,
                                    anchorHour: h,
                                    currentHour: h,
                                  });
                                } else {
                                  handleCellPointerDown(venue, h);
                                }
                              }
                            }}
                            title={
                              info.booking
                                ? `${venue.name} ${minutesToHHMM(h * 60)}–${minutesToHHMM((h + 1) * 60)}: ${info.booking.eventName} (${info.state})`
                                : `${venue.name} ${minutesToHHMM(h * 60)}–${minutesToHHMM((h + 1) * 60)}: ${info.state}`
                            }
                            aria-label={`${venue.name} ${minutesToHHMM(h * 60)} to ${minutesToHHMM((h + 1) * 60)} ${info.state}`}
                            className={`w-full h-11 rounded-lg border border-transparent text-[10px] font-mono font-semibold flex items-center justify-center transition-colors ${cellClass}`}
                          >
                            {shortText}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
