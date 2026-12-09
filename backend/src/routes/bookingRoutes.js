import { Router } from 'express';
import { createBooking, myBookings, updateBooking, cancelBooking, listAllBookings } from '../controllers/bookingController.js';
import { authorize } from '../middleware/role.js';

const router = Router();
router.get('/all', authorize('admin', 'authority'), listAllBookings);
router.get('/my', authorize('student'), myBookings);
router.post('/', authorize('student'), createBooking);
router.put('/:id', authorize('student', 'admin'), updateBooking);
router.delete('/:id', authorize('student', 'admin'), cancelBooking);
export default router;
