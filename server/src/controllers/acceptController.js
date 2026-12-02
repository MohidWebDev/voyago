import crypto from 'crypto';
import mongoose from 'mongoose';
import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';
import { canShare, seatsFor } from '../utils/sharing.js';
import { emitToUser, emitToDrivers } from '../socket.js';
import { DRIVER_ACTIVE } from './driverController.js';
import { present } from './rideController.js';

// Captain: accept an open request at its fixed fare. The passenger is assigned straight away.
export const acceptRide = async (req, res) => {
  const driver = req.user;
  if (!driver.isOnline) return res.status(400).json({ message: 'Go online to accept rides' });
  if (await Ride.findOne({ driver: driver._id, status: { $in: DRIVER_ACTIVE } }))
    return res.status(409).json({ message: 'You already have an active ride' });

  // Only a captain whose vehicle matches the requested category can take the ride
  const open = {
    _id: req.params.id,
    status: 'requested',
    expiresAt: { $gt: new Date() },
    vehicleType: driver.vehicle?.type,
  };
  const candidate = await Ride.findOne(open).select('offeredFare');
  if (!candidate) return res.status(409).json({ message: 'This ride is no longer available' });

  // Atomic: only one captain can win the ride. The trip id is created up front so the ride points
  // at its trip in the same update; the trip itself is saved right after winning.
  const tripId = new mongoose.Types.ObjectId();
  const ride = await Ride.findOneAndUpdate(
    open,
    {
      status: 'accepted',
      driver: driver._id,
      trip: tripId,
      finalFare: candidate.offeredFare, // fixed fare, no negotiation
      startPin: String(crypto.randomInt(1000, 10000)),
      shareToken: crypto.randomBytes(12).toString('hex'),
    },
    { new: true }
  ).select('+startPin');
  if (!ride) return res.status(409).json({ message: 'Another captain just took this ride' });

  // This ride starts the trip: its fare is the base fare and its route is what later riders are matched to
  await Trip.create({
    _id: tripId,
    driver: driver._id,
    vehicleType: ride.vehicleType,
    baseFare: ride.finalFare,
    capacity: seatsFor(ride.vehicleType),
    shareable: !!ride.shareable && canShare(ride.vehicleType),
    anchorPickup: ride.pickup,
    anchorDropoff: ride.dropoff,
  });

  emitToDrivers('ride:removed', { rideId: ride._id }); // disappears from every other captain's list
  emitToUser(ride.passenger, 'ride:updated', { rideId: ride._id, status: 'accepted' });
  res.json({ ride: await present(ride, { forDriver: true }) });
};
