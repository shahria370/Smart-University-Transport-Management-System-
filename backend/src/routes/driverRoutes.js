import { Router } from 'express';
import { overview, startTrip, updateTrip, updateBusStatus, updateLocation } from '../controllers/driverController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.use(authorize('driver'));
router.get('/overview', overview);
router.post('/trips', startTrip);
router.put('/trips/:id', updateTrip);
router.put('/bus-status', updateBusStatus);
router.post('/location', updateLocation);
export default router;
