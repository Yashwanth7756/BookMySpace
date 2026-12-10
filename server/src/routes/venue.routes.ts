import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import {
  listVenues,
  getVenue,
  createVenueHandler,
  updateVenueHandler,
  getAvailability,
} from '../controllers/venue.controller';

const router = Router();

router.get('/', authenticate, listVenues);
router.get('/:id', authenticate, getVenue);
router.get('/:id/availability', authenticate, getAvailability);
router.post('/', authenticate, requireRole('ADMIN'), createVenueHandler);
router.patch('/:id', authenticate, requireRole('ADMIN'), updateVenueHandler);

export default router;
