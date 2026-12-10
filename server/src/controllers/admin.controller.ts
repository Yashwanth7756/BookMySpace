import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Venue } from '../models/Venue';
import { Booking } from '../models/Booking';
import { createUserSchema } from '../validators/admin.validators';

export async function listUsersHandler(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function createUserHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const existing = await User.findOne({ email: parsed.data.email.toLowerCase() });
    if (existing) {
      res.status(409).json({ message: 'Email already in use' });
      return;
    }
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      department: parsed.data.department,
      role: parsed.data.role,
    });
    const { passwordHash: _, ...safe } = user.toObject();
    res.status(201).json(safe);
  } catch (err: any) {
    res.status(400).json({ message: err.message });
  }
}

export async function getStatsHandler(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const [
      totalUsers,
      totalVenues,
      activeVenues,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      rejectedBookings,
      cancelledBookings,
    ] = await Promise.all([
      User.countDocuments(),
      Venue.countDocuments(),
      Venue.countDocuments({ isActive: true }),
      Booking.countDocuments(),
      Booking.countDocuments({
        status: { $in: ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'] },
      }),
      Booking.countDocuments({ status: 'CONFIRMED' }),
      Booking.countDocuments({ status: 'REJECTED' }),
      Booking.countDocuments({ status: 'CANCELLED' }),
    ]);

    // Department breakdown
    const deptStats = await Booking.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    res.json({
      totalUsers,
      totalVenues,
      activeVenues,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      rejectedBookings,
      cancelledBookings,
      byDepartment: deptStats,
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}
