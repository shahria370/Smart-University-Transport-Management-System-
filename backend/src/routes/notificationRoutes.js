import { Router } from 'express';
import { listNotifications, unreadCount, markRead, markAllRead, sendNotification, deleteNotification } from '../controllers/notificationController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.get('/', listNotifications);
router.get('/unread-count', unreadCount);
router.put('/read-all', markAllRead);
router.put('/:id/read', markRead);
router.post('/', authorize('admin'), sendNotification);
router.delete('/:id', authorize('admin'), deleteNotification);
export default router;
