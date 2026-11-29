import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  estimate, createRide, getActiveRide, getRide, cancelRide,
} from '../controllers/rideController.js';

const router = Router();
router.use(protect);
router.post('/estimate', requireRole('passenger'), estimate);
router.post('/', requireRole('passenger'), asyncHandler(createRide));
router.get('/active', requireRole('passenger'), asyncHandler(getActiveRide));
router.get('/:id', asyncHandler(getRide));
router.patch('/:id/cancel', requireRole('passenger'), asyncHandler(cancelRide));
export default router;
