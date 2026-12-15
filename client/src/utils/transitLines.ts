export interface TransitLineInfo {
  code: 'L1' | 'L2' | 'L3' | 'L4';
  hex: string;
  textColor: '#FFFFFF' | '#0A0A0A';
  name: string;
}

export const TRANSIT_LINES: TransitLineInfo[] = [
  { code: 'L1', hex: '#E4572E', textColor: '#FFFFFF', name: 'Main Auditorium' },
  { code: 'L2', hex: '#17A2A2', textColor: '#FFFFFF', name: 'Seminar Hall 1' },
  { code: 'L3', hex: '#F2B134', textColor: '#0A0A0A', name: 'Seminar Hall 2' },
  { code: 'L4', hex: '#6C4AB6', textColor: '#FFFFFF', name: 'Conference Hall' },
];

export function getTransitLine(venueName: string, index = 0): TransitLineInfo {
  const lower = venueName.toLowerCase();
  if (lower.includes('auditorium')) return TRANSIT_LINES[0];
  if (lower.includes('1')) return TRANSIT_LINES[1];
  if (lower.includes('2')) return TRANSIT_LINES[2];
  if (lower.includes('conference')) return TRANSIT_LINES[3];
  return TRANSIT_LINES[index % TRANSIT_LINES.length];
}

export type TransitStatusTone =
  | 'Available'
  | 'Pending'
  | 'Confirmed'
  | 'Booked'
  | 'Rejected'
  | 'Cancelled';

export function getStatusPillClasses(tone: TransitStatusTone): string {
  switch (tone) {
    case 'Available':
      return 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';
    case 'Pending':
      return 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';
    case 'Confirmed':
      return 'bg-[#DBEAFE] text-[#1D4ED8] border-[#BFDBFE]';
    case 'Booked':
    case 'Rejected':
      return 'bg-[#FEE2E2] text-[#B91C1C] border-[#FECACA]';
    case 'Cancelled':
      return 'bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]';
  }
}
