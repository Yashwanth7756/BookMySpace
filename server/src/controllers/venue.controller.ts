import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import {
  getAllVenues,
  getVenueById,
  createVenue,
  updateVenue,
  getVenueAvailability,
} from '../services/venue.service';
import { createVenueSchema, updateVenueSchema } from '../validators/venue.validators';

export async function listVenues(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const venues = await getAllVenues();
    res.json(venues);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function getVenue(req: AuthRequest, res: Response): Promise<void> {
  try {
    const venue = await getVenueById(req.params.id);
    if (!venue) { res.status(404).json({ message: 'Venue not found' }); return; }
    res.json(venue);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}

export async function createVenueHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = createVenueSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const venue = await createVenue(parsed.data);
    res.status(201).json(venue);
  } catch (err: any) {
    res.status(400).json({ message: err.message });
  }
}

export async function updateVenueHandler(req: AuthRequest, res: Response): Promise<void> {
  const parsed = updateVenueSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
    return;
  }
  try {
    const venue = await updateVenue(req.params.id, parsed.data);
    if (!venue) { res.status(404).json({ message: 'Venue not found' }); return; }
    res.json(venue);
  } catch (err: any) {
    res.status(400).json({ message: err.message });
  }
}

export async function getAvailability(req: AuthRequest, res: Response): Promise<void> {
  const { date } = req.query;
  if (!date || typeof date !== 'string') {
    res.status(400).json({ message: 'Query param ?date=YYYY-MM-DD is required' });
    return;
  }
  try {
    const bookings = await getVenueAvailability(req.params.id, date);
    res.json(bookings);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
}
