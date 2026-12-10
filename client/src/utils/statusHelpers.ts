import { BookingStatus } from '../types';

export const STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING_HOD: 'Pending HOD',
  PENDING_PRINCIPAL: 'Pending Principal',
  PENDING_INCHARGE: 'Pending In-charge',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

// Consistent AA-contrast palette:
// Pending = Amber, Confirmed/Booked = Royal Slate-Blue, Rejected = Red, Cancelled = Stone
export const STATUS_COLORS: Record<BookingStatus, string> = {
  PENDING_HOD: 'bg-amber-50 text-amber-900 border-amber-300',
  PENDING_PRINCIPAL: 'bg-amber-50 text-amber-900 border-amber-300',
  PENDING_INCHARGE: 'bg-amber-50 text-amber-900 border-amber-300',
  CONFIRMED: 'bg-sky-50 text-sky-900 border-sky-300',
  REJECTED: 'bg-red-50 text-red-800 border-red-300',
  CANCELLED: 'bg-paper-100 text-ink-500 border-paper-300',
};

export const STAGE_STEPS = [
  { status: 'PENDING_HOD', label: 'HOD Review', role: 'HOD' },
  { status: 'PENDING_PRINCIPAL', label: 'Principal Review', role: 'PRINCIPAL' },
  { status: 'PENDING_INCHARGE', label: 'Venue In-charge', role: 'VENUE_INCHARGE' },
  { status: 'CONFIRMED', label: 'Confirmed', role: null },
] as const;

export function getStatusStep(status: BookingStatus): number {
  const steps = ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE', 'CONFIRMED'];
  const idx = steps.indexOf(status);
  return idx === -1 ? 0 : idx;
}
