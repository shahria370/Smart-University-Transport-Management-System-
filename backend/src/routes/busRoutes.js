import { Router } from 'express';
import { listBuses, createBus, updateBus, deleteBus } from '../controllers/busController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.get('/', listBuses);
router.post('/', authorize('admin'), createBus);
router.put('/:id', authorize('admin'), updateBus);
router.delete('/:id', authorize('admin'), deleteBus);
export default router;
