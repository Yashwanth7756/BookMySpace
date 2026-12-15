import React from 'react';
import { Booking } from '../../types';
import { getStatusPillClasses } from '../../utils/transitLines';

export function TimeStrip({
  date,
  bookings,
  selectedStart,
  selectedEnd,
  onSelectSlot,
}: {
  date: string;
  bookings: Booking[];
  selectedStart?: string;
  selectedEnd?: string;
  onSelectSlot?: (start: string, end: string) => void;
}) {
  const hours = Array.from({ length: 14 }, (_, i) => i + 8);

  const getStatus = (hour: number): 'Available' | 'Pending' | 'Booked' => {
    const slotStart = new Date(`${date}T${String(hour).padStart(2, '0')}:00:00+05:30`);
    const slotEnd = new Date(`${date}T${String(hour + 1).padStart(2, '0')}:00:00+05:30`);
    for (const b of bookings) {
      const bs = new Date(b.startDateTime);
      const be = new Date(b.endDateTime);
      if (bs < slotEnd && be > slotStart) {
        if (b.status === 'CONFIRMED') return 'Booked';
        if (['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(b.status)) {
          return 'Pending';
        }
      }
    }
    return 'Available';
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
      {hours.map((h) => {
        const status = getStatus(h);
        const start = `${String(h).padStart(2, '0')}:00`;
        const end = `${String(h + 1).padStart(2, '0')}:00`;
        const isSelected = selectedStart === start && selectedEnd === end;
        const clickable = Boolean(onSelectSlot && status === 'Available');

        return (
          <button
            key={h}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onSelectSlot?.(start, end)}
            className={`p-2.5 rounded-xl border text-left transition-colors duration-300 ${
              isSelected
                ? 'bg-brand text-white border-brand'
                : getStatusPillClasses(status)
            } ${!clickable ? 'cursor-default' : 'hover:opacity-90 cursor-pointer'}`}
          >
            <span className="block font-mono text-xs font-semibold">
              {start} to {end}
            </span>
            <span className="block text-[11px] mt-0.5">{status}</span>
          </button>
        );
      })}
    </div>
  );
}
