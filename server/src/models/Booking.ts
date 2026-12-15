import mongoose, { Document, Schema, Types } from 'mongoose';

export type BookingStatus =
  | 'PENDING_HOD'
  | 'PENDING_PRINCIPAL'
  | 'PENDING_INCHARGE'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED';

export const BOOKING_STATUS: BookingStatus[] = [
  'PENDING_HOD',
  'PENDING_PRINCIPAL',
  'PENDING_INCHARGE',
  'CONFIRMED',
  'REJECTED',
  'CANCELLED',
];

export const BLOCKING_STATUSES: BookingStatus[] = [
  'PENDING_HOD',
  'PENDING_PRINCIPAL',
  'PENDING_INCHARGE',
  'CONFIRMED',
];

export interface IBooking extends Document {
  eventName: string;
  eventType: string;
  description: string;
  organizerId: Types.ObjectId;
  department: string;
  venueId: Types.ObjectId;
  startDateTime: Date;
  endDateTime: Date;
  expectedParticipants: number;
  facilitiesRequired: string[];
  specialRequirements: string;
  status: BookingStatus;
  previousBookingId?: Types.ObjectId;
  rescheduleCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    eventName: { type: String, required: true, trim: true },
    eventType: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    organizerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    department: { type: String, required: true },
    venueId: { type: Schema.Types.ObjectId, ref: 'Venue', required: true },
    startDateTime: { type: Date, required: true },
    endDateTime: { type: Date, required: true },
    expectedParticipants: { type: Number, required: true, min: 1 },
    facilitiesRequired: [{ type: String }],
    specialRequirements: { type: String, default: '' },
    status: { type: String, enum: BOOKING_STATUS, default: 'PENDING_HOD' },
    previousBookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    rescheduleCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Compound index for conflict detection queries
bookingSchema.index({ venueId: 1, status: 1, startDateTime: 1, endDateTime: 1 });

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);
