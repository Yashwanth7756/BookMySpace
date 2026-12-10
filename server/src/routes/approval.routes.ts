import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import { getPendingHandler, getApproverHistoryHandler } from '../controllers/approval.controller';

const router = Router();

router.get(
  '/pending',
  authenticate,
  requireRole('HOD', 'PRINCIPAL', 'VENUE_INCHARGE'),
  getPendingHandler
);

router.get(
  '/history',
  authenticate,
  requireRole('HOD', 'PRINCIPAL', 'VENUE_INCHARGE'),
  getApproverHistoryHandler
);

export default router;
