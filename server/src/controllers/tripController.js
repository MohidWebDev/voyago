import Ride from '../models/Ride.js';
import { emitToUser } from '../socket.js';
import Trip from '../models/Trip.js';
import { rideLeftTrip } from '../utils/tripState.js';
import { recalculateShares } from '../utils/fareSplit.js';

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

  // Starting the ride needs the passenger's 4-digit PIN (limited to 5 wrong tries)
  if (status === 'in_progress') {
    const current = await Ride.findOne({ _id: req.params.id, driver: req.user._id, status: 'arrived' })
      .select('+startPin');
    if (!current)
      return res.status(409).json({ message: 'This step is not available for the ride right now' });
    if ((current.pinAttempts || 0) >= 5)
      return res.status(429).json({ message: 'Too many incorrect PIN attempts. Please cancel the ride.' });
    if (String(req.body.pin) !== current.startPin) {
      await Ride.updateOne({ _id: current._id }, { $inc: { pinAttempts: 1 } });
      return res.status(400).json({ message: 'Incorrect PIN. Ask the passenger for her 4-digit start PIN.' });
    }
  }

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

  if (status === 'completed') await rideLeftTrip(ride.trip); // she has been dropped off: free her seat

  if (status === 'in_progress' && ride.trip) {
    // She is now on board: count her as the next rider and split the trip fare again. Everyone's
    // screen is updated, including riders who started earlier (their fare drops as others join).
    const trip = await Trip.findOneAndUpdate({ _id: ride.trip }, { $inc: { startedCount: 1 } }, { new: true });
    await Ride.updateOne({ _id: ride._id }, { shareIndex: (trip?.startedCount || 1) - 1 });
    const updated = await recalculateShares(ride.trip);
    updated.forEach((r) => emitToUser(r.passenger, 'ride:updated', { rideId: r._id, fareChanged: true }));
    const fresh = await Ride.findById(ride._id).populate('passenger', 'name phone rating ratingCount');
    if (fresh) return res.json({ ride: fresh });
  }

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
  await rideLeftTrip(ride.trip, { cancelled: ride._id });
  emitToUser(ride.passenger, 'ride:cancelled', { rideId: ride._id });
  res.json({ ride });
};

// Passenger: confirm the cash was handed to the captain
export const confirmPaid = async (req, res) => {
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, passenger: req.user._id, status: 'completed' },
    { $set: { paidAt: new Date() } },
    { new: true }
  );
  if (!ride) return res.status(409).json({ message: 'Only completed rides can be marked as paid' });
  res.json({ paidAt: ride.paidAt });
};

// Captain: confirm the cash was received
export const confirmCollected = async (req, res) => {
  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, driver: req.user._id, status: 'completed' },
    { $set: { collectedAt: new Date() } },
    { new: true }
  );
  if (!ride) return res.status(409).json({ message: 'Only completed rides can be marked as collected' });
  res.json({ collectedAt: ride.collectedAt });
};
