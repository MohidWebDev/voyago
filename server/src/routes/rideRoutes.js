import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import {
  estimate, createRide, getActiveRide, getRide, cancelRide, raiseFare,
} from '../controllers/rideController.js';
import { createOffer, listOffers, acceptOffer, rejectOffer } from '../controllers/offerController.js';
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
router.patch('/:id/fare', requireRole('passenger'), asyncHandler(raiseFare));
router.patch('/:id/cancel', requireRole('passenger'), asyncHandler(cancelRide));

// Trip progress (driver)
router.patch('/:id/status', requireRole('driver'), asyncHandler(updateStatus));
router.post('/:id/paid', requireRole('passenger'), asyncHandler(confirmPaid));
router.post('/:id/collected', requireRole('driver'), asyncHandler(confirmCollected));
router.patch('/:id/driver-cancel', requireRole('driver'), asyncHandler(driverCancel));

// Bidding
router.post('/:id/offers', requireRole('driver'), asyncHandler(createOffer));
router.get('/:id/offers', requireRole('passenger'), asyncHandler(listOffers));
router.post('/:id/offers/:offerId/accept', requireRole('passenger'), asyncHandler(acceptOffer));
router.post('/:id/offers/:offerId/reject', requireRole('passenger'), asyncHandler(rejectOffer));
export default router;
