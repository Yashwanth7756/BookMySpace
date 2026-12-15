import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireRole } from '../middleware/requireRole';
import {
  listUsersHandler,
  createUserHandler,
  getStatsHandler,
  getReportsHandler,
} from '../controllers/admin.controller';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/users', listUsersHandler);
router.post('/users', createUserHandler);
router.get('/stats', getStatsHandler);
router.get('/reports', getReportsHandler);

export default router;
