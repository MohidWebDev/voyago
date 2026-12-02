import crypto from 'crypto';
import mongoose from 'mongoose';
import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';
import { emitToUser, emitToDrivers } from '../socket.js';
import { DRIVER_ACTIVE } from './driverController.js';
import { present } from './rideController.js';
import { canShare, checkJoin, seatsFor, previewShare, splitFare, JOIN_MESSAGES } from '../utils/sharing.js';
import { releaseSeat } from '../utils/tripState.js';
import { freshLocation } from '../utils/location.js';

const newPin = () => String(crypto.randomInt(1000, 10000));
const newToken = () => crypto.randomBytes(12).toString('hex');

// Captain: accept an open request at its fixed fare.
//  - A free captain starts a new trip and the passenger is assigned straight away.
//  - A captain who is already on a shareable trip can accept a passenger that fits it (nearby pickup
//    and drop-off, free seat): the passenger joins the trip instead of starting a new one.
export const acceptRide = async (req, res) => {
  const driver = req.user;
  if (!driver.isOnline) return res.status(400).json({ message: 'Go online to accept rides' });

  const busy = await Ride.findOne({ driver: driver._id, status: { $in: DRIVER_ACTIVE } });
  if (busy) {
    const trip = await Trip.findOne({ driver: driver._id, status: 'active' });
    if (!trip) return res.status(409).json({ message: 'You already have an active ride' });
    return joinTrip(req, res, trip);
  }
  return startTrip(req, res);
};

// Only a captain whose vehicle matches the requested category can take the ride
const openFilter = (req, driver) => ({
  _id: req.params.id,
  status: 'requested',
  expiresAt: { $gt: new Date() },
  vehicleType: driver.vehicle?.type,
});

async function startTrip(req, res) {
  const driver = req.user;
  const open = openFilter(req, driver);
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
      startPin: newPin(),
      shareToken: newToken(),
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
    anchorRide: ride._id,
    anchorPickup: ride.pickup,
    anchorDropoff: ride.dropoff,
  });

  emitToDrivers('ride:removed', { rideId: ride._id }); // disappears from every other captain's list
  emitToUser(ride.passenger, 'ride:updated', { rideId: ride._id, status: 'accepted' });
  res.json({ ride: await present(ride, { forDriver: true }) });
}

// A captain who already has a trip takes another passenger onto it
async function joinTrip(req, res, trip) {
  const driver = req.user;
  const open = openFilter(req, driver);
  const candidate = await Ride.findOne(open).select('offeredFare shareable pickup dropoff vehicleType');
  if (!candidate) return res.status(409).json({ message: 'This ride is no longer available' });

  const verdict = checkJoin({
    trip: {
      shareable: trip.shareable,
      status: trip.status,
      vehicleType: trip.vehicleType,
      anchorPickup: trip.anchorPickup.location.coordinates,
      anchorDropoff: trip.anchorDropoff.location.coordinates,
    },
    seatsTaken: trip.seatsTaken,
    request: {
      vehicleType: candidate.vehicleType,
      shareable: candidate.shareable,
      pickup: candidate.pickup.location.coordinates,
      dropoff: candidate.dropoff.location.coordinates,
    },
    driverLocation: freshLocation(driver), // a stale position cannot be used to match a rider
  });
  if (!verdict.ok) return res.status(409).json({ message: JOIN_MESSAGES[verdict.reason] || 'This passenger cannot join your trip.' });

  // Reserve a seat atomically: two requests accepted at the same moment can never take the last seat
  const reserved = await Trip.findOneAndUpdate(
    { _id: trip._id, status: 'active', shareable: true, seatsTaken: { $lt: trip.capacity } },
    { $inc: { seatsTaken: 1 } },
    { new: true }
  );
  if (!reserved) return res.status(409).json({ message: JOIN_MESSAGES.full });

  // Claim the ride. Until the captain starts her ride the fare shown is only an estimate:
  // the base fare shared between everyone in the vehicle now.
  const riders = reserved.seatsTaken;
  const estimate = previewShare(reserved.baseFare, riders);
  const ride = await Ride.findOneAndUpdate(
    { ...open, shareable: true },
    {
      status: 'accepted',
      driver: driver._id,
      trip: trip._id,
      finalFare: estimate,
      shareCount: riders,
      startPin: newPin(),
      shareToken: newToken(),
    },
    { new: true }
  ).select('+startPin');
  if (!ride) {
    await releaseSeat(trip._id); // someone else took her first: give the seat back
    return res.status(409).json({ message: 'Another captain just took this ride' });
  }

  emitToDrivers('ride:removed', { rideId: ride._id });
  emitToUser(ride.passenger, 'ride:updated', { rideId: ride._id, status: 'accepted' });
  // The earlier passengers learn that someone is joining
  const others = await Ride.find({ trip: trip._id, _id: { $ne: ride._id }, status: { $in: ['accepted', 'arrived', 'in_progress'] } }).select('passenger');
  (others || []).forEach((o) => emitToUser(o.passenger, 'ride:updated', { rideId: o._id }));
  res.json({ ride: await present(ride, { forDriver: true }), joined: true, riders, baseFare: reserved.baseFare, shares: splitFare(reserved.baseFare, riders) });
}
