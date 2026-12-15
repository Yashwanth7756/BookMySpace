import mongoose, { Types } from 'mongoose';
import { Booking, BLOCKING_STATUSES } from '../models/Booking';
import { Venue } from '../models/Venue';
import { User } from '../models/User';
import { Approval } from '../models/Approval';
import { CreateBookingInput, RescheduleBookingInput } from '../validators/booking.validators';
import { createNotification } from './notification.service';
import { IUser } from '../models/User';

// Convert HH:MM to minutes since midnight
function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

// Get HH:MM for a UTC date in IST
function getISTTime(date: Date): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  const h = ist.getUTCHours().toString().padStart(2, '0');
  const m = ist.getUTCMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

// Get YYYY-MM-DD for a UTC date in IST
function getISTDate(date: Date): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export async function createBooking(input: CreateBookingInput, organizer: IUser) {
  const venue = await Venue.findById(input.venueId);
  if (!venue) throw new Error('Venue not found');
  if (!venue.isActive) throw new Error('Venue is not active');

  if (input.previousBookingId) {
    const prev = await Booking.findById(input.previousBookingId);
    if (!prev) throw new Error('Previous booking not found');
    if (prev.organizerId.toString() !== organizer._id.toString()) {
      throw new Error('You can only resubmit your own booking');
    }
    if (prev.status !== 'REJECTED') {
      throw new Error('Only rejected bookings can be resubmitted');
    }
  }

  const start = new Date(input.startDateTime);
  const end = new Date(input.endDateTime);

  // Validate participants
  if (input.expectedParticipants > venue.capacity) {
    throw new Error(
      `Expected participants (${input.expectedParticipants}) exceeds venue capacity (${venue.capacity})`
    );
  }

  // Validate same IST day & operating hours (compare in IST)
  if (getISTDate(start) !== getISTDate(end)) {
    throw new Error('Bookings must start and end on the same day (Asia/Kolkata)');
  }
  const startTime = getISTTime(start);
  const endTime = getISTTime(end);
  const openMin = toMinutes(venue.operatingHours.open);
  const closeMin = toMinutes(venue.operatingHours.close);
  if (toMinutes(startTime) < openMin || toMinutes(endTime) > closeMin) {
    throw new Error(
      `Booking must be within operating hours (${venue.operatingHours.open}–${venue.operatingHours.close} IST)`
    );
  }

  // --- Race-safe conflict detection via MongoDB transaction ---
  const session = await mongoose.startSession();
  let booking;
  try {
    await session.withTransaction(async () => {
      // Serialize concurrent bookings for the same venue by acquiring a write lock on the Venue document.
      // Under WiredTiger snapshot isolation, two concurrent inserts won't conflict on their own,
      // so incrementing bookingLockSeq forces WriteConflict + automatic retry with a fresh snapshot.
      const lockedVenue = await Venue.findOneAndUpdate(
        { _id: new Types.ObjectId(input.venueId), isActive: true },
        { $inc: { bookingLockSeq: 1 } },
        { session, new: true }
      );
      if (!lockedVenue) {
        throw new Error('Venue not found or not active');
      }

      // Check for overlapping bookings (atomic within transaction)
      const conflict = await Booking.findOne({
        venueId: new Types.ObjectId(input.venueId),
        status: { $in: BLOCKING_STATUSES },
        startDateTime: { $lt: end },
        endDateTime: { $gt: start },
      }).session(session);

      if (conflict) {
        throw new Error(
          `Venue is already booked from ${conflict.startDateTime.toISOString()} to ${conflict.endDateTime.toISOString()}`
        );
      }

      const [created] = await Booking.create(
        [
          {
            eventName: input.eventName,
            eventType: input.eventType,
            description: input.description,
            organizerId: organizer._id,
            department: organizer.department,
            venueId: new Types.ObjectId(input.venueId),
            startDateTime: start,
            endDateTime: end,
            expectedParticipants: input.expectedParticipants,
            facilitiesRequired: input.facilitiesRequired,
            specialRequirements: input.specialRequirements,
            status: 'PENDING_HOD',
            previousBookingId: input.previousBookingId
              ? new Types.ObjectId(input.previousBookingId)
              : undefined,
          },
        ],
        { session }
      );
      booking = created;

      // Notify HODs of the same department
      const hods = await User.find({
        role: 'HOD',
        department: organizer.department,
      }).session(session);

      await Promise.all(
        hods.map((hod) =>
          createNotification(
            hod._id as Types.ObjectId,
            `New booking request: "${input.eventName}" from ${organizer.name} (${organizer.department})`,
            (created._id as Types.ObjectId),
            session
          )
        )
      );
    });
  } finally {
    await session.endSession();
  }

  return booking;
}

export async function getMyBookings(organizerId: string) {
  return Booking.find({ organizerId })
    .populate('venueId', 'name location capacity')
    .sort({ createdAt: -1 });
}

export async function getBookingById(bookingId: string) {
  return Booking.findById(bookingId)
    .populate('organizerId', 'name email department')
    .populate('venueId', 'name location capacity facilities operatingHours inchargeId');
}

export async function cancelBooking(bookingId: string, userId: string) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new Error('Booking not found');
  if (booking.organizerId.toString() !== userId) {
    throw new Error('You can only cancel your own bookings');
  }
  const cancellable = ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE'];
  if (!cancellable.includes(booking.status)) {
    throw new Error(`Cannot cancel a booking with status: ${booking.status}`);
  }
  booking.status = 'CANCELLED';
  await booking.save();

  await createNotification(
    booking.organizerId,
    `Your booking "${booking.eventName}" has been cancelled`,
    booking._id as Types.ObjectId
  );

  return booking;
}

export async function rescheduleBooking(
  bookingId: string,
  input: RescheduleBookingInput,
  organizer: IUser
) {
  const existing = await Booking.findById(bookingId);
  if (!existing) throw new Error('Booking not found');
  if (existing.organizerId.toString() !== organizer._id.toString()) {
    throw new Error('You can only reschedule your own bookings');
  }
  const reschedulable = ['PENDING_HOD', 'PENDING_PRINCIPAL', 'PENDING_INCHARGE', 'CONFIRMED'];
  if (!reschedulable.includes(existing.status)) {
    throw new Error(`Cannot reschedule a booking with status: ${existing.status}`);
  }

  const targetVenueId = input.venueId || existing.venueId.toString();
  const venue = await Venue.findById(targetVenueId);
  if (!venue) throw new Error('Venue not found');
  if (!venue.isActive) throw new Error('Venue is not active');

  if (existing.expectedParticipants > venue.capacity) {
    throw new Error(
      `Expected participants (${existing.expectedParticipants}) exceeds venue capacity (${venue.capacity})`
    );
  }

  const start = new Date(input.startDateTime);
  const end = new Date(input.endDateTime);

  if (getISTDate(start) !== getISTDate(end)) {
    throw new Error('Bookings must start and end on the same day (Asia/Kolkata)');
  }
  const startTime = getISTTime(start);
  const endTime = getISTTime(end);
  const openMin = toMinutes(venue.operatingHours.open);
  const closeMin = toMinutes(venue.operatingHours.close);
  if (toMinutes(startTime) < openMin || toMinutes(endTime) > closeMin) {
    throw new Error(
      `Booking must be within operating hours (${venue.operatingHours.open}–${venue.operatingHours.close} IST)`
    );
  }

  const oldRange = `${getISTDate(existing.startDateTime)} ${getISTTime(existing.startDateTime)}–${getISTTime(existing.endDateTime)} IST`;
  const newRange = `${getISTDate(start)} ${startTime}–${endTime} IST`;

  const session = await mongoose.startSession();
  let updatedBooking;
  try {
    await session.withTransaction(async () => {
      const lockedVenue = await Venue.findOneAndUpdate(
        { _id: new Types.ObjectId(targetVenueId), isActive: true },
        { $inc: { bookingLockSeq: 1 } },
        { session, new: true }
      );
      if (!lockedVenue) {
        throw new Error('Venue not found or not active');
      }

      const conflict = await Booking.findOne({
        _id: { $ne: existing._id },
        venueId: new Types.ObjectId(targetVenueId),
        status: { $in: BLOCKING_STATUSES },
        startDateTime: { $lt: end },
        endDateTime: { $gt: start },
      }).session(session);

      if (conflict) {
        throw new Error(
          `Venue is already booked from ${conflict.startDateTime.toISOString()} to ${conflict.endDateTime.toISOString()}`
        );
      }

      const updated = await Booking.findByIdAndUpdate(
        existing._id,
        {
          venueId: new Types.ObjectId(targetVenueId),
          startDateTime: start,
          endDateTime: end,
          status: 'PENDING_HOD',
          $inc: { rescheduleCount: 1 },
        },
        { session, new: true }
      );
      updatedBooking = updated;

      const reasonNote = input.reason?.trim() ? ` (${input.reason.trim()})` : '';
      await Approval.create(
        [
          {
            bookingId: existing._id,
            approverId: organizer._id,
            role: 'ORGANIZER',
            decision: 'RESCHEDULED',
            comments: `Rescheduled from ${oldRange} to ${newRange}${reasonNote}`,
          },
        ],
        { session }
      );

      const hods = await User.find({
        role: 'HOD',
        department: existing.department,
      }).session(session);

      await Promise.all([
        ...hods.map((hod) =>
          createNotification(
            hod._id as Types.ObjectId,
            `Rescheduled booking "${existing.eventName}" (${newRange}) needs HOD review`,
            existing._id as Types.ObjectId,
            session
          )
        ),
        createNotification(
          existing.organizerId,
          `Your booking "${existing.eventName}" was rescheduled to ${newRange} and sent to HOD for review`,
          existing._id as Types.ObjectId,
          session
        ),
      ]);
    });
  } finally {
    await session.endSession();
  }

  return updatedBooking;
}

export async function getCalendarBookings(params: {
  start?: string;
  end?: string;
  venueId?: string;
  department?: string;
}) {
  const filter: Record<string, any> = {
    status: { $in: BLOCKING_STATUSES },
  };
  if (params.start && params.end) {
    filter.startDateTime = { $lt: new Date(params.end) };
    filter.endDateTime = { $gt: new Date(params.start) };
  }
  if (params.venueId) {
    filter.venueId = new Types.ObjectId(params.venueId);
  }
  if (params.department) {
    filter.department = params.department;
  }

  return Booking.find(filter)
    .populate('venueId', 'name location capacity operatingHours')
    .populate('organizerId', 'name department')
    .sort({ startDateTime: 1 });
}
