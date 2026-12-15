import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Notification } from '../models/Notification';

export async function getNotificationsHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const notifications = await Notification.find({ userId: req.user!._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function markReadHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      res.status(404).json({ message: 'Notification not found' });
      return;
    }
    res.json(notification);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function markAllReadHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const result = await Notification.updateMany(
      { userId: req.user!._id, isRead: false },
      { isRead: true }
    );
    res.json({ updated: result.modifiedCount });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}
