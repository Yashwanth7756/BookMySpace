import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getNotificationsHandler, markReadHandler, markAllReadHandler } from '../controllers/notification.controller';

const router = Router();

router.get('/', authenticate, getNotificationsHandler);
router.patch('/read-all', authenticate, markAllReadHandler);
router.patch('/:id/read', authenticate, markReadHandler);

export default router;
