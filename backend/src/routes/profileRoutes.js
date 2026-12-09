import { Router } from 'express';
import { getProfile, updateProfile, changePassword } from '../controllers/profileController.js';

const router = Router();
router.get('/', getProfile);
router.put('/', updateProfile);
router.put('/password', changePassword);
export default router;
