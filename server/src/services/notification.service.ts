import { Notification } from '../models/Notification';
import { Types } from 'mongoose';

export async function createNotification(
  userId: Types.ObjectId | string,
  message: string,
  bookingId: Types.ObjectId | string,
  session?: any
): Promise<void> {
  const opts = session ? { session } : {};
  await Notification.create(
    [{ userId, message, bookingId, isRead: false }],
    opts
  );
}
