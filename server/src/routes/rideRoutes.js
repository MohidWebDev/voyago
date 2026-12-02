import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  estimate, createRide, getActiveRide, getRide, cancelRide,
} from '../controllers/rideController.js';
import { acceptRide } from '../controllers/acceptController.js';
import { nearby } from '../controllers/nearbyController.js';
import { updateStatus, driverCancel, confirmPaid, confirmCollected } from '../controllers/tripController.js';
import { getHistory, rateRide } from '../controllers/historyController.js';

const router = Router();
router.use(protect);
router.post('/estimate', requireRole('passenger'), estimate);
router.post('/nearby', requireRole('passenger'), asyncHandler(nearby));
router.post('/', requireRole('passenger'), asyncHandler(createRide));
router.get('/active', requireRole('passenger'), asyncHandler(getActiveRide));
router.get('/history', asyncHandler(getHistory)); // before '/:id'
router.get('/:id', asyncHandler(getRide));
router.post('/:id/rate', asyncHandler(rateRide));
router.patch('/:id/cancel', requireRole('passenger'), asyncHandler(cancelRide));

// Trip progress (driver)
router.patch('/:id/status', requireRole('driver'), asyncHandler(updateStatus));
router.post('/:id/paid', requireRole('passenger'), asyncHandler(confirmPaid));
router.post('/:id/collected', requireRole('driver'), asyncHandler(confirmCollected));
router.patch('/:id/driver-cancel', requireRole('driver'), asyncHandler(driverCancel));

// Captain accepts an open request at its fixed fare
router.post('/:id/accept', requireRole('driver'), asyncHandler(acceptRide));
export default router;
