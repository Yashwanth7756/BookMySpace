import { Booking, BookingStatus } from '../models/Booking';
import { Approval } from '../models/Approval';
import { User, UserRole } from '../models/User';
import { Venue } from '../models/Venue';
import { createNotification } from './notification.service';
import { Types } from 'mongoose';

// Maps each status to the role that can act on it
const STAGE_ROLE_MAP: Record<string, UserRole> = {
  PENDING_HOD: 'HOD',
  PENDING_PRINCIPAL: 'PRINCIPAL',
  PENDING_INCHARGE: 'VENUE_INCHARGE',
};

// Next status after approval at each stage
const NEXT_STATUS_MAP: Record<string, BookingStatus> = {
  PENDING_HOD: 'PENDING_PRINCIPAL',
  PENDING_PRINCIPAL: 'PENDING_INCHARGE',
  PENDING_INCHARGE: 'CONFIRMED',
};

export async function getPendingForUser(userId: string, role: UserRole) {
  if (role === 'HOD') {
    const hod = await User.findById(userId);
    if (!hod) throw new Error('User not found');
    return Booking.find({ status: 'PENDING_HOD', department: hod.department })
      .populate('organizerId', 'name email department')
      .populate('venueId', 'name location')
      .sort({ createdAt: -1 });
  }

  if (role === 'PRINCIPAL') {
    return Booking.find({ status: 'PENDING_PRINCIPAL' })
      .populate('organizerId', 'name email department')
      .populate('venueId', 'name location')
      .sort({ createdAt: -1 });
  }

  if (role === 'VENUE_INCHARGE') {
    // Find venues assigned to this incharge
    const venues = await Venue.find({ inchargeId: userId });
    const venueIds = venues.map((v) => v._id);
    return Booking.find({
      status: 'PENDING_INCHARGE',
      venueId: { $in: venueIds },
    })
      .populate('organizerId', 'name email department')
      .populate('venueId', 'name location')
      .sort({ createdAt: -1 });
  }

  return [];
}

export async function approveBooking(
  bookingId: string,
  approverId: string,
  role: UserRole,
  comments: string
) {
  // ADMIN can never approve
  if (role === 'ADMIN') {
    throw new Error('Admin cannot approve bookings');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');

  const expectedRole = STAGE_ROLE_MAP[booking.status];
  if (!expectedRole) {
    throw new Error(`Booking is not in an approvable state: ${booking.status}`);
  }
  if (expectedRole !== role) {
    throw new Error(
      `Only ${expectedRole} can approve at this stage (current: ${booking.status})`
    );
  }

  // Scope check: HOD must match department
  if (role === 'HOD') {
    const approver = await User.findById(approverId);
    if (!approver || approver.department !== booking.department) {
      throw new Error('HOD can only approve bookings from their own department');
    }
  }

  // Scope check: Incharge must manage the venue
  if (role === 'VENUE_INCHARGE') {
    const venue = await Venue.findById(booking.venueId);
    if (!venue || venue.inchargeId.toString() !== approverId) {
      throw new Error('Venue incharge can only approve bookings for their assigned venues');
    }
  }

  const nextStatus = NEXT_STATUS_MAP[booking.status];
  booking.status = nextStatus;
  await booking.save();

  await Approval.create({
    bookingId: booking._id,
    approverId,
    role,
    decision: 'APPROVED',
    comments,
  });

  // Send notifications
  const organizerId = booking.organizerId as Types.ObjectId;
  const bookingId_ = booking._id as Types.ObjectId;

  if (nextStatus === 'PENDING_PRINCIPAL') {
    const principals = await User.find({ role: 'PRINCIPAL' });
    await Promise.all(
      principals.map((p) =>
        createNotification(
          p._id as Types.ObjectId,
          `Booking "${booking.eventName}" has been approved by HOD and needs your review`,
          bookingId_
        )
      )
    );
    await createNotification(
      organizerId,
      `Your booking "${booking.eventName}" was approved by HOD and is now pending Principal approval`,
      bookingId_
    );
  } else if (nextStatus === 'PENDING_INCHARGE') {
    const venue = await Venue.findById(booking.venueId);
    if (venue) {
      await createNotification(
        venue.inchargeId,
        `Booking "${booking.eventName}" needs your venue approval`,
        bookingId_
      );
    }
    await createNotification(
      organizerId,
      `Your booking "${booking.eventName}" was approved by Principal and is now pending Venue Incharge approval`,
      bookingId_
    );
  } else if (nextStatus === 'CONFIRMED') {
    await createNotification(
      organizerId,
      `🎉 Your booking "${booking.eventName}" has been CONFIRMED!`,
      bookingId_
    );
  }

  return booking;
}

export async function rejectBooking(
  bookingId: string,
  approverId: string,
  role: UserRole,
  comments: string
) {
  if (role === 'ADMIN') {
    throw new Error('Admin cannot reject bookings');
  }
  if (!comments || comments.trim().length < 5) {
    throw new Error('Rejection reason is required (minimum 5 characters)');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');

  const expectedRole = STAGE_ROLE_MAP[booking.status];
  if (!expectedRole) {
    throw new Error(`Booking is not in a rejectable state: ${booking.status}`);
  }
  if (expectedRole !== role) {
    throw new Error(
      `Only ${expectedRole} can reject at this stage (current: ${booking.status})`
    );
  }

  if (role === 'HOD') {
    const approver = await User.findById(approverId);
    if (!approver || approver.department !== booking.department) {
      throw new Error('HOD can only reject bookings from their own department');
    }
  }

  if (role === 'VENUE_INCHARGE') {
    const venue = await Venue.findById(booking.venueId);
    if (!venue || venue.inchargeId.toString() !== approverId) {
      throw new Error('Venue incharge can only reject bookings for their assigned venues');
    }
  }

  booking.status = 'REJECTED';
  await booking.save();

  await Approval.create({
    bookingId: booking._id,
    approverId,
    role,
    decision: 'REJECTED',
    comments,
  });

  const organizerId = booking.organizerId as Types.ObjectId;
  await createNotification(
    organizerId,
    `❌ Your booking "${booking.eventName}" was rejected by ${role}: ${comments}`,
    booking._id as Types.ObjectId
  );

  return booking;
}

export async function getApprovalHistory(bookingId: string) {
  return Approval.find({ bookingId })
    .populate('approverId', 'name email role')
    .sort({ createdAt: 1 });
}

export async function getApprovalHistoryForUser(userId: string) {
  return Approval.find({ approverId: userId })
    .populate({
      path: 'bookingId',
      populate: [
        { path: 'venueId', select: 'name location' },
        { path: 'organizerId', select: 'name email department' },
      ],
    })
    .sort({ createdAt: -1 })
    .limit(50);
}
