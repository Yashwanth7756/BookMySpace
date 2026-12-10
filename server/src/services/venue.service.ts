import { Venue } from '../models/Venue';
import { Booking, BLOCKING_STATUSES } from '../models/Booking';
import { CreateVenueInput, UpdateVenueInput } from '../validators/venue.validators';
import { Types } from 'mongoose';
import { User } from '../models/User';

export async function getAllVenues() {
  return Venue.find().populate('inchargeId', 'name email');
}

export async function getVenueById(id: string) {
  return Venue.findById(id).populate('inchargeId', 'name email');
}

export async function createVenue(input: CreateVenueInput) {
  // Validate incharge exists and has correct role
  const incharge = await User.findById(input.inchargeId);
  if (!incharge || incharge.role !== 'VENUE_INCHARGE') {
    throw new Error('inchargeId must reference a user with VENUE_INCHARGE role');
  }
  return Venue.create(input);
}

export async function updateVenue(id: string, input: UpdateVenueInput) {
  if (input.inchargeId) {
    const incharge = await User.findById(input.inchargeId);
    if (!incharge || incharge.role !== 'VENUE_INCHARGE') {
      throw new Error('inchargeId must reference a user with VENUE_INCHARGE role');
    }
  }
  return Venue.findByIdAndUpdate(id, input, { new: true, runValidators: true });
}

export async function getVenueAvailability(venueId: string, date: string) {
  // date format: YYYY-MM-DD (Asia/Kolkata date)
  // We store UTC; IST = UTC+5:30
  const dayStartIST = new Date(`${date}T00:00:00+05:30`);
  const dayEndIST = new Date(`${date}T23:59:59+05:30`);

  const bookings = await Booking.find({
    venueId: new Types.ObjectId(venueId),
    status: { $in: BLOCKING_STATUSES },
    startDateTime: { $lt: dayEndIST },
    endDateTime: { $gt: dayStartIST },
  }).select('startDateTime endDateTime status eventName organizerId').populate('organizerId', 'name department');

  return bookings;
}
