import React from 'react';
import { Booking, Venue } from '../../types';
import { formatTimeIST, toMinutes, minutesToHHMM } from '../../utils/dateHelpers';

interface AvailabilityGridProps {
  venue: Venue;
  date: string;
  bookings: Booking[];
  onSelectSlot?: (startHour: string, endHour: string) => void;
  selectedStart?: string;
  selectedEnd?: string;
}

export function AvailabilityGrid({
  venue,
  date,
  bookings,
  onSelectSlot,
  selectedStart,
  selectedEnd,
}: AvailabilityGridProps) {
  const openHour = Math.floor(toMinutes(venue.operatingHours.open) / 60);
  const closeMinutes = toMinutes(venue.operatingHours.close);
  const closeHour = Math.ceil(closeMinutes / 60);

  const slots: {
    label: string;
    startTime: string;
    endTime: string;
    state: 'AVAILABLE' | 'PENDING' | 'BOOKED';
    booking?: Booking;
  }[] = [];

  for (let h = openHour; h < closeHour; h++) {
    const startTime = minutesToHHMM(h * 60);
    const endMin = Math.min((h + 1) * 60, closeMinutes);
    const endTime = minutesToHHMM(endMin);

    const slotStart = new Date(`${date}T${startTime}:00+05:30`);
    const slotEnd = new Date(`${date}T${endTime}:00+05:30`);

    const matching = bookings.find((b) => {
      const bStart = new Date(b.startDateTime);
      const bEnd = new Date(b.endDateTime);
      return bStart < slotEnd && bEnd > slotStart;
    });

    let state: 'AVAILABLE' | 'PENDING' | 'BOOKED' = 'AVAILABLE';
    if (matching) {
      state = matching.status === 'CONFIRMED' ? 'BOOKED' : 'PENDING';
    }

    slots.push({
      label: `${startTime} – ${endTime}`,
      startTime,
      endTime,
      state,
      booking: matching,
    });
  }

  const isSelected = (s: string, e: string) => {
    if (!selectedStart || !selectedEnd) return false;
    return s >= selectedStart && e <= selectedEnd;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="badge bg-emerald-50 text-emerald-900 border-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
          Available
        </span>
        <span className="badge bg-amber-50 text-amber-900 border-amber-300">
          <span className="w-2 h-2 rounded-full bg-amber-600" aria-hidden="true" />
          Pending Approval
        </span>
        <span className="badge bg-sky-50 text-sky-900 border-sky-300">
          <span className="w-2 h-2 rounded-full bg-sky-700" aria-hidden="true" />
          Booked (Confirmed)
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {slots.map((slot) => {
          const selected = slot.state === 'AVAILABLE' && isSelected(slot.startTime, slot.endTime);
          const styleMap = {
            AVAILABLE: selected
              ? 'bg-crest-600 border-crest-700 text-white shadow-sm ring-2 ring-crest-600/30'
              : 'bg-emerald-50/70 border-emerald-300 text-emerald-950 hover:bg-emerald-100/80',
            PENDING: 'bg-amber-50/80 border-amber-300 text-amber-950 cursor-not-allowed',
            BOOKED: 'bg-sky-50/80 border-sky-300 text-sky-950 cursor-not-allowed',
          };

          const clickable = slot.state === 'AVAILABLE' && !!onSelectSlot;

          return (
            <button
              key={slot.label}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && onSelectSlot!(slot.startTime, slot.endTime)}
              className={`p-3 rounded-xl border text-left transition-all ${styleMap[slot.state]} ${
                clickable ? 'cursor-pointer active:scale-[0.98]' : ''
              }`}
            >
              <div className="text-xs font-mono font-semibold">{slot.label}</div>
              <div className="text-[11px] font-semibold mt-1 truncate">
                {slot.state === 'AVAILABLE'
                  ? selected
                    ? 'Selected'
                    : 'Available'
                  : slot.booking
                  ? `${slot.state === 'BOOKED' ? 'Booked' : 'Pending'}: ${slot.booking.eventName}`
                  : slot.state}
              </div>
              {slot.booking && (
                <div className="text-[10px] opacity-80 font-mono mt-0.5">
                  {formatTimeIST(slot.booking.startDateTime)}–{formatTimeIST(slot.booking.endDateTime)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
