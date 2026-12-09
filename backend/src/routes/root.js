import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import authRoutes from './authRoutes.js';
import profileRoutes from './profileRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import busRoutes from './busRoutes.js';
import routeRoutes from './routeRoutes.js';
import scheduleRoutes from './scheduleRoutes.js';
import bookingRoutes from './bookingRoutes.js';
import trackingRoutes from './trackingRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import driverRoutes from './driverRoutes.js';
import adminRoutes from './adminRoutes.js';
import facultyRoutes from './facultyRoutes.js';

const router = Router();

router.use('/auth', authRoutes); // public: register + login

router.use(authenticate); // everything below needs a valid token
router.use('/profile', profileRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/buses', busRoutes);
router.use('/routes', routeRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/bookings', bookingRoutes);
router.use('/tracking', trackingRoutes);
router.use('/notifications', notificationRoutes);
router.use('/driver', driverRoutes);
router.use('/admin', adminRoutes);
router.use('/faculty', facultyRoutes);

export default router;
