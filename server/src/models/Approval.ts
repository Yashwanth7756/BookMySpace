import mongoose, { Document, Schema, Types } from 'mongoose';
import { UserRole } from './User';

export type ApprovalDecision = 'APPROVED' | 'REJECTED' | 'RESCHEDULED';

export interface IApproval extends Document {
  bookingId: Types.ObjectId;
  approverId: Types.ObjectId;
  role: UserRole;
  decision: ApprovalDecision;
  comments: string;
  createdAt: Date;
}

const approvalSchema = new Schema<IApproval>(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    approverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'],
      required: true,
    },
    decision: { type: String, enum: ['APPROVED', 'REJECTED', 'RESCHEDULED'], required: true },
    comments: { type: String, default: '' },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Never delete approval records — no deleteOne/deleteMany exposed

export const Approval = mongoose.model<IApproval>('Approval', approvalSchema);
