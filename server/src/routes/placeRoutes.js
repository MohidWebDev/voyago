import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { savePlace, removePlace } from '../controllers/placeController.js';

const router = Router();
router.use(protect, requireRole('passenger'));
router.put('/:key', asyncHandler(savePlace));
router.delete('/:key', asyncHandler(removePlace));
export default router;
