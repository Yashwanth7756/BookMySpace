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

function getCurrentISTMonth(): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 7);
}

function parseMonthRangeIST(monthStr: string): { start: Date; end: Date; daysInMonth: number } {
  const [y, m] = monthStr.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const start = new Date(`${monthStr}-01T00:00:00+05:30`);
  const endDay = String(daysInMonth).padStart(2, '0');
  const end = new Date(`${monthStr}-${endDay}T23:59:59.999+05:30`);
  return { start, end, daysInMonth };
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function shiftMonth(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return dt.toISOString().slice(0, 7);
}

function getBookingISTMonth(date: Date): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 7);
}

export async function getReportsHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const rawMonth = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
      ? req.query.month
      : getCurrentISTMonth();
    const department =
      typeof req.query.department === 'string' && req.query.department.trim()
        ? req.query.department.trim()
        : '';

    const { start, end, daysInMonth } = parseMonthRangeIST(rawMonth);

    const trendMonths = Array.from({ length: 6 }, (_, i) => shiftMonth(rawMonth, i - 5));
    const trendStart = parseMonthRangeIST(trendMonths[0]).start;

    const bookingFilter: Record<string, any> = {
      startDateTime: { $gte: trendStart, $lte: end },
    };
    if (department) {
      bookingFilter.department = department;
    }

    const [venues, allBookings, deptUsers, deptBookings] = await Promise.all([
      Venue.find().sort({ name: 1 }),
      Booking.find(bookingFilter),
      User.distinct('department'),
      Booking.distinct('department'),
    ]);

    const departments = Array.from(new Set([...deptUsers, ...deptBookings]))
      .filter((d): d is string => Boolean(d && d.trim()))
      .sort();

    const monthBookings = allBookings.filter(
      (b) => b.startDateTime >= start && b.startDateTime <= end
    );

    const venueUtilization = venues.map((v) => {
      const vBookings = monthBookings.filter((b) => b.venueId.toString() === v._id.toString());
      const confirmed = vBookings.filter((b) => b.status === 'CONFIRMED');
      const pending = vBookings.filter((b) =>
        ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(b.status)
      );

      const sumHours = (list: typeof vBookings) =>
        list.reduce(
          (acc, b) => acc + (b.endDateTime.getTime() - b.startDateTime.getTime()) / (1000 * 60 * 60),
          0
        );

      const confirmedHours = Number(sumHours(confirmed).toFixed(1));
      const pendingHours = Number(sumHours(pending).toFixed(1));
      const dailyHours = Math.max(1, (toMinutes(v.operatingHours.close) - toMinutes(v.operatingHours.open)) / 60);
      const availableHours = Number((dailyHours * daysInMonth).toFixed(1));
      const utilizationPct = Math.min(100, Number(((confirmedHours / availableHours) * 100).toFixed(1)));

      return {
        venueId: v._id,
        name: v.name,
        location: v.location,
        capacity: v.capacity,
        isActive: v.isActive,
        confirmedBookings: confirmed.length,
        pendingBookings: pending.length,
        confirmedHours,
        pendingHours,
        availableHours,
        utilizationPct,
      };
    });

    const monthlyTrend = trendMonths.map((m) => {
      const list = allBookings.filter((b) => getBookingISTMonth(b.startDateTime) === m);
      const confirmed = list.filter((b) => b.status === 'CONFIRMED');
      const confirmedHours = Number(
        confirmed
          .reduce(
            (acc, b) => acc + (b.endDateTime.getTime() - b.startDateTime.getTime()) / (1000 * 60 * 60),
            0
          )
          .toFixed(1)
      );
      return {
        month: m,
        total: list.length,
        confirmed: confirmed.length,
        pending: list.filter((b) =>
          ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(b.status)
        ).length,
        rejected: list.filter((b) => b.status === 'REJECTED').length,
        cancelled: list.filter((b) => b.status === 'CANCELLED').length,
        confirmedHours,
      };
    });

    const deptMap = new Map<
      string,
      {
        department: string;
        total: number;
        confirmed: number;
        pending: number;
        rejected: number;
        cancelled: number;
        confirmedHours: number;
      }
    >();

    for (const b of monthBookings) {
      const key = b.department || 'Unassigned';
      const entry = deptMap.get(key) || {
        department: key,
        total: 0,
        confirmed: 0,
        pending: 0,
        rejected: 0,
        cancelled: 0,
        confirmedHours: 0,
      };
      entry.total += 1;
      if (b.status === 'CONFIRMED') {
        entry.confirmed += 1;
        entry.confirmedHours +=
          (b.endDateTime.getTime() - b.startDateTime.getTime()) / (1000 * 60 * 60);
      } else if (['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'].includes(b.status)) {
        entry.pending += 1;
      } else if (b.status === 'REJECTED') {
        entry.rejected += 1;
      } else if (b.status === 'CANCELLED') {
        entry.cancelled += 1;
      }
      deptMap.set(key, entry);
    }

    const departmentBreakdown = Array.from(deptMap.values())
      .map((d) => ({ ...d, confirmedHours: Number(d.confirmedHours.toFixed(1)) }))
      .sort((a, b) => b.total - a.total);

    res.json({
      month: rawMonth,
      department: department || 'ALL',
      departments,
      daysInMonth,
      venueUtilization,
      monthlyTrend,
      departmentBreakdown,
    });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}
