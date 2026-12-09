import { Router } from 'express';
import { createRequest, myRequests, listRequests, decideRequest } from '../controllers/facultyController.js';
import { authorize } from '../middleware/role.js';
const router = Router();
router.get('/requests', authorize('teacher'), myRequests);
router.post('/requests', authorize('teacher'), createRequest);
router.get('/admin/requests', authorize('admin'), listRequests);
router.put('/admin/requests/:id', authorize('admin'), decideRequest);
export default router;
