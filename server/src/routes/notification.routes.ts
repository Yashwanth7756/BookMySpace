import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getNotificationsHandler, markReadHandler } from '../controllers/notification.controller';

const router = Router();

router.get('/', authenticate, getNotificationsHandler);
router.patch('/:id/read', authenticate, markReadHandler);

export default router;
