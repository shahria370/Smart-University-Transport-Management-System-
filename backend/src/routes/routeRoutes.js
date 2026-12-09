import { Router } from 'express';
import { listRoutes, getRoute, createRoute, updateRoute, deleteRoute } from '../controllers/routeController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.get('/', listRoutes);
router.get('/:id', getRoute);
router.post('/', authorize('admin'), createRoute);
router.put('/:id', authorize('admin'), updateRoute);
router.delete('/:id', authorize('admin'), deleteRoute);
export default router;
