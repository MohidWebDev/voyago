import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { getProfile, updateProfile, deleteAccount } from '../controllers/profileController.js';

const router = Router();
router.use(protect);
router.get('/', asyncHandler(getProfile));
router.patch('/', asyncHandler(updateProfile));
router.delete('/', asyncHandler(deleteAccount));
export default router;
