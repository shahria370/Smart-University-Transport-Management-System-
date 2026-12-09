import { Router } from 'express';
import { listSchedules, seatMap, createSchedule, updateSchedule, deleteSchedule } from '../controllers/scheduleController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.get('/', listSchedules);
router.get('/:id/seats', seatMap);
router.post('/', authorize('admin'), createSchedule);
router.put('/:id', authorize('admin'), updateSchedule);
router.delete('/:id', authorize('admin'), deleteSchedule);
export default router;
