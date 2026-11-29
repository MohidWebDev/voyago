import { Router } from 'express';
import { protect, requireRole } from '../middleware/auth.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { getMe, setStatus, getRequests, getActiveRide } from '../controllers/driverController.js';
import { getEarnings } from '../controllers/historyController.js';

const router = Router();
router.use(protect, requireRole('driver'));
router.get('/me', getMe);
router.patch('/status', asyncHandler(setStatus));
router.get('/requests', asyncHandler(getRequests));
router.get('/earnings', asyncHandler(getEarnings));
router.get('/active-ride', asyncHandler(getActiveRide));
export default router;
