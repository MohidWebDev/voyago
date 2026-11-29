import Ride from '../models/Ride.js';
import { emitToUser } from '../socket.js';

// Allowed driver-driven transitions: next status -> required current status
const FLOW = {
  arrived: 'accepted',
  in_progress: 'arrived',
  completed: 'in_progress',
};

// Driver: move the ride along (arrived -> in_progress -> completed)
export const updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!FLOW[status]) return res.status(400).json({ message: 'Invalid status' });

  const set = { status };
  if (status === 'in_progress') set.startedAt = new Date();
  if (status === 'completed') set.completedAt = new Date();

  // Atomic check: right driver and right previous status
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, driver: req.user._id, status: FLOW[status] },
    set,
    { new: true }
  ).populate('passenger', 'name phone rating ratingCount');
  if (!ride)
    return res.status(409).json({ message: 'This step is not available for the ride right now' });

  emitToUser(ride.passenger._id, 'ride:updated', { rideId: ride._id, status });
  res.json({ ride });
};

// Driver: cancel before the trip starts
export const driverCancel = async (req, res) => {
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, driver: req.user._id, status: { $in: ['accepted', 'arrived'] } },
    { status: 'cancelled', cancelledBy: 'driver' },
    { new: true }
  );
  if (!ride) return res.status(409).json({ message: 'This ride can no longer be cancelled' });
  emitToUser(ride.passenger, 'ride:cancelled', { rideId: ride._id });
  res.json({ ride });
};
