import { Router } from 'express';
import { listUsers, listDrivers, createUser, updateUser, deleteUser } from '../controllers/adminController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.get('/users', authorize('admin', 'authority'), listUsers);
router.get('/drivers', authorize('admin'), listDrivers);
router.post('/users', authorize('admin'), createUser);
router.put('/users/:id', authorize('admin'), updateUser);
router.delete('/users/:id', authorize('admin'), deleteUser);
export default router;
