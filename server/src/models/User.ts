import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'ORGANIZER' | 'HOD' | 'PRINCIPAL' | 'VENUE_INCHARGE' | 'ADMIN';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  department: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    department: { type: String, default: '' },
    role: {
      type: String,
      enum: ['ORGANIZER', 'HOD', 'PRINCIPAL', 'VENUE_INCHARGE', 'ADMIN'],
      required: true,
    },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
