import { BookingStatus } from '../../types';
import { STATUS_LABELS, STATUS_COLORS } from '../../utils/statusHelpers';

export function StatusBadge({ status }: { status: BookingStatus }) {
  const dotColor: Record<BookingStatus, string> = {
    PENDING_HOD: 'bg-amber-600',
    PENDING_PRINCIPAL: 'bg-amber-600',
    PENDING_INCHARGE: 'bg-amber-600',
    CONFIRMED: 'bg-sky-700',
    REJECTED: 'bg-red-700',
    CANCELLED: 'bg-ink-400',
  };

  return (
    <span className={`badge ${STATUS_COLORS[status]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor[status]}`} aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function RoleBadge({ role }: { role: string }) {
  const colors: Record<string, string> = {
    ADMIN: 'bg-crest-50 text-crest-800 border-crest-200',
    HOD: 'bg-sky-50 text-sky-900 border-sky-200',
    PRINCIPAL: 'bg-brass-50 text-brass-700 border-brass-300',
    VENUE_INCHARGE: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    ORGANIZER: 'bg-paper-100 text-ink-900 border-paper-300',
  };
  const labels: Record<string, string> = {
    ADMIN: 'Admin',
    HOD: 'HOD',
    PRINCIPAL: 'Principal',
    VENUE_INCHARGE: 'Venue In-charge',
    ORGANIZER: 'Organizer',
  };
  return (
    <span className={`badge ${colors[role] || 'bg-paper-100 text-ink-700 border-paper-300'}`}>
      {labels[role] || role}
    </span>
  );
}
