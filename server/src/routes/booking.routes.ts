import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import {
  createBookingHandler,
  getMyBookingsHandler,
  getBookingByIdHandler,
  approveHandler,
  rejectHandler,
  cancelHandler,
  rescheduleHandler,
  getCalendarBookingsHandler,
} from '../controllers/booking.controller';

const router = Router();

router.post('/', authenticate, requireRole('ORGANIZER'), createBookingHandler);
router.get('/mine', authenticate, requireRole('ORGANIZER'), getMyBookingsHandler);
router.get('/calendar', authenticate, getCalendarBookingsHandler);
router.get('/:id', authenticate, getBookingByIdHandler);
router.post('/:id/approve', authenticate, requireRole('HOD', 'PRINCIPAL', 'VENUE_INCHARGE'), approveHandler);
router.post('/:id/reject', authenticate, requireRole('HOD', 'PRINCIPAL', 'VENUE_INCHARGE'), rejectHandler);
router.post('/:id/cancel', authenticate, requireRole('ORGANIZER'), cancelHandler);
router.post('/:id/reschedule', authenticate, requireRole('ORGANIZER'), rescheduleHandler);

export default router;
