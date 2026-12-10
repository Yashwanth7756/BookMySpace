import { Booking, Venue } from '../types';
import { getNowMinutesIST, getTodayIST, minutesToHHMM, toMinutes } from './dateHelpers';

export type LiveVenueState = 'FREE' | 'PENDING' | 'BOOKED' | 'CLOSED' | 'INACTIVE';

export interface LiveVenueStatus {
  state: LiveVenueState;
  label: string;
  currentBooking?: Booking;
  nextFreeSlot: string;
}

export function computeLiveVenueStatus(venue: Venue, todayBookings: Booking[]): LiveVenueStatus {
  if (!venue.isActive) {
    return { state: 'INACTIVE', label: 'Inactive', nextFreeSlot: 'Unavailable' };
  }

  const today = getTodayIST();
  const nowMin = getNowMinutesIST();
  const openMin = toMinutes(venue.operatingHours.open);
  const closeMin = toMinutes(venue.operatingHours.close);
  const nowDate = new Date();

  const activeNow = todayBookings.find((b) => {
    const start = new Date(b.startDateTime);
    const end = new Date(b.endDateTime);
    return start <= nowDate && end > nowDate;
  });

  // Find next free 1-hour window starting from max(current hour, open)
  let nextFreeSlot = 'No free slots today';
  const startSearchHour = Math.max(Math.floor(openMin / 60), Math.floor(nowMin / 60));
  const closeHour = Math.floor(closeMin / 60);

  for (let h = startSearchHour; h < closeHour; h++) {
    const s = `${minutesToHHMM(h * 60)}`;
    const e = `${minutesToHHMM((h + 1) * 60)}`;
    const slotStart = new Date(`${today}T${s}:00+05:30`);
    const slotEnd = new Date(`${today}T${e}:00+05:30`);
    if (slotEnd <= nowDate) continue;

    const busy = todayBookings.some((b) => {
      const bStart = new Date(b.startDateTime);
      const bEnd = new Date(b.endDateTime);
      return bStart < slotEnd && bEnd > slotStart;
    });

    if (!busy) {
      nextFreeSlot = `${s} – ${e} IST`;
      break;
    }
  }

  if (nowMin < openMin || nowMin >= closeMin) {
    return {
      state: 'CLOSED',
      label: `Closed (${venue.operatingHours.open}–${venue.operatingHours.close})`,
      nextFreeSlot: nowMin < openMin ? `Opens ${venue.operatingHours.open} IST` : 'Tomorrow',
    };
  }

  if (activeNow) {
    const isConfirmed = activeNow.status === 'CONFIRMED';
    return {
      state: isConfirmed ? 'BOOKED' : 'PENDING',
      label: isConfirmed ? 'In use now' : 'Pending now',
      currentBooking: activeNow,
      nextFreeSlot,
    };
  }

  return {
    state: 'FREE',
    label: 'Available now',
    nextFreeSlot,
  };
}

// Fuzzy-ish search: exact substring match OR ordered character subsequence / token match
export function fuzzyMatchVenue(query: string, venue: Venue): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const target = `${venue.name} ${venue.location} ${venue.facilities.join(' ')}`.toLowerCase();

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.every((t) => target.includes(t))) return true;

  // Subsequence match on venue name for typos like "audtorium"
  const name = venue.name.toLowerCase();
  let qi = 0;
  for (let i = 0; i < name.length && qi < q.length; i++) {
    if (name[i] === q[qi]) qi++;
  }
  return qi === q.length;
}
