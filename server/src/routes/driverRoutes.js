import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { getMe, setStatus, getRequests, getActiveRide, getTrip, finishTrip } from '../controllers/driverController.js';
import { getEarnings } from '../controllers/historyController.js';

const router = Router();
router.use(protect, requireRole('driver'));
router.get('/me', getMe);
router.patch('/status', asyncHandler(setStatus));
router.get('/requests', asyncHandler(getRequests));
router.get('/earnings', asyncHandler(getEarnings));
router.get('/active-ride', asyncHandler(getActiveRide));
router.get('/trip', asyncHandler(getTrip)); // current trip with every passenger on it
router.post('/trip/:id/finish', asyncHandler(finishTrip));
export default router;
