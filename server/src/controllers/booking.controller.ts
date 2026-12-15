import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  createBookingSchema,
  approvalSchema,
  rejectionSchema,
  rescheduleBookingSchema,
} from '../validators/booking.validators';
import {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  rescheduleBooking,
  getCalendarBookings,
} from '../services/booking.service';
import { approveBooking, rejectBooking, getApprovalHistory } from '../services/approval.service';

export async function createBookingHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const booking = await createBooking(parsed.data, req.user!);
    res.status(201).json(booking);
  } catch (err: any) {
    const status = err.message.includes('already booked') ? 409 : 400;
    res.status(status).json({ message: err.message });
  }
}

export async function getMyBookingsHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const bookings = await getMyBookings(req.user!._id.toString());
    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function getBookingByIdHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const booking = await getBookingById(req.params.id);
    if (!booking) { res.status(404).json({ message: 'Booking not found' }); return; }

    const user = req.user!;
    const orgId = (booking.organizerId as any)?._id?.toString() ?? booking.organizerId?.toString();
    if (user.role === 'ORGANIZER' && orgId !== user._id.toString()) {
      res.status(403).json({ message: 'You can only view your own bookings' });
      return;
    }
    if (user.role === 'HOD' && booking.department !== user.department) {
      res.status(403).json({ message: 'HOD can only view bookings from their own department' });
      return;
    }
    if (user.role === 'VENUE_INCHARGE') {
      const venueInchargeId = (booking.venueId as any)?.inchargeId?.toString();
      if (venueInchargeId && venueInchargeId !== user._id.toString()) {
        res.status(403).json({ message: 'Venue incharge can only view bookings for assigned venues' });
        return;
      }
    }

    const history = await getApprovalHistory(req.params.id);
    res.json({ booking, approvalHistory: history });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function approveHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = approvalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const booking = await approveBooking(
      req.params.id,
      req.user!._id.toString(),
      req.user!.role,
      parsed.data.comments
    );
    res.json(booking);
  } catch (err: any) {
    const status = err.message.includes('cannot') || err.message.includes('Only') ? 403 : 400;
    res.status(status).json({ message: err.message });
  }
}

export async function rejectHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = rejectionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const booking = await rejectBooking(
      req.params.id,
      req.user!._id.toString(),
      req.user!.role,
      parsed.data.comments
    );
    res.json(booking);
  } catch (err: any) {
    const status = err.message.includes('cannot') || err.message.includes('Only') ? 403 : 400;
    res.status(status).json({ message: err.message });
  }
}

export async function cancelHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const booking = await cancelBooking(req.params.id, req.user!._id.toString());
    res.json(booking);
  } catch (err: any) {
    res.status(400).json({ message: err.message });
  }
}

export async function rescheduleHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = rescheduleBookingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const booking = await rescheduleBooking(req.params.id, parsed.data, req.user!);
    res.json(booking);
  } catch (err: any) {
    const status = err.message.includes('already booked')
      ? 409
      : err.message.includes('only reschedule')
      ? 403
      : 400;
    res.status(status).json({ message: err.message });
  }
}

export async function getCalendarBookingsHandler(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { start, end, venueId, department } = req.query;
    const bookings = await getCalendarBookings({
      start: typeof start === 'string' ? start : undefined,
      end: typeof end === 'string' ? end : undefined,
      venueId: typeof venueId === 'string' && venueId ? venueId : undefined,
      department: typeof department === 'string' && department ? department : undefined,
    });
    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}
