import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IVenue extends Document {
  name: string;
  location: string;
  capacity: number;
  facilities: string[];
  operatingHours: { open: string; close: string };
  inchargeId: Types.ObjectId;
  isActive: boolean;
  bookingLockSeq: number;
  createdAt: Date;
  updatedAt: Date;
}

const venueSchema = new Schema<IVenue>(
  {
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1 },
    facilities: [{ type: String, trim: true }],
    operatingHours: {
      open: { type: String, required: true, default: '08:00' },
      close: { type: String, required: true, default: '22:00' },
    },
    inchargeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    isActive: { type: Boolean, default: true },
    bookingLockSeq: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Venue = mongoose.model<IVenue>('Venue', venueSchema);
