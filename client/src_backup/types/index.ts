export type UserRole = 'ORGANIZER' | 'HOD' | 'PRINCIPAL' | 'VENUE_INCHARGE' | 'ADMIN';

export interface User {
  _id: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  createdAt?: string;
}

export interface Venue {
  _id: string;
  name: string;
  location: string;
  capacity: number;
  facilities: string[];
  operatingHours: { open: string; close: string };
  inchargeId: User | string;
  isActive: boolean;
}

export type BookingStatus =
  | 'PENDING_HOD'
  | 'PENDING_PRINCIPAL'
  | 'PENDING_INCHARGE'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED';

export interface Booking {
  _id: string;
  eventName: string;
  eventType: string;
  description: string;
  organizerId: User | string;
  department: string;
  venueId: Venue | string;
  startDateTime: string;
  endDateTime: string;
  expectedParticipants: number;
  facilitiesRequired: string[];
  specialRequirements: string;
  status: BookingStatus;
  previousBookingId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Approval {
  _id: string;
  bookingId: string | Booking;
  approverId: User;
  role: UserRole;
  decision: 'APPROVED' | 'REJECTED';
  comments: string;
  createdAt: string;
}

export interface Notification {
  _id: string;
  userId: string;
  message: string;
  isRead: boolean;
  bookingId: string;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalVenues: number;
  activeVenues: number;
  totalBookings: number;
  pendingBookings: number;
  confirmedBookings: number;
  rejectedBookings: number;
  cancelledBookings: number;
  byDepartment: { _id: string; count: number }[];
}
