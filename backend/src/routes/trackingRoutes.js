import { Router } from 'express';
import { liveBuses } from '../controllers/trackingController.js';

const router = Router();
router.get('/', liveBuses);
export default router;
