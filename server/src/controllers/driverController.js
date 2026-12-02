import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';
import { checkJoin, previewShare } from '../utils/sharing.js';
import { NEARBY_KM, EARTH_KM } from '../utils/nearby.js';
import { distanceKm } from '../utils/fare.js';

export const DRIVER_ACTIVE = ['accepted', 'arrived', 'in_progress'];

export const getMe = (req, res) => {
  const { isOnline, location } = req.user;
  res.json({ isOnline, location: location?.coordinates || null });
};

export const setStatus = async (req, res) => {
  const { online, lat, lng } = req.body;
  const driver = req.user;
  if (online) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng))
      return res.status(400).json({ message: 'Your location is required to go online' });
    driver.isOnline = true;
    driver.location = { type: 'Point', coordinates: [lng, lat] };
  } else {
    if (await Ride.findOne({ driver: driver._id, status: { $in: DRIVER_ACTIVE } }))
      return res.status(400).json({ message: 'Finish your current ride before going offline' });
    driver.isOnline = false;
  }
  await driver.save();
  res.json({ isOnline: driver.isOnline });
};

// Open ride requests near the captain.
//  - Free captain: every open request for her vehicle category within 5 km.
//  - Captain already on a shareable trip: only passengers who can join that trip (nearby pickup and
//    drop-off, a free seat, captain within 1 km of the pickup), each marked with `sharedMatch`.
export const getRequests = async (req, res) => {
  const driver = req.user;
  if (!driver.isOnline || !driver.location?.coordinates) return res.json({ requests: [] });
  const here = driver.location.coordinates;

  const busy = await Ride.findOne({ driver: driver._id, status: { $in: DRIVER_ACTIVE } });
  const trip = busy ? await Trip.findOne({ driver: driver._id, status: 'active' }) : null;
  if (busy && (!trip || !trip.shareable)) return res.json({ requests: [] }); // on a ride that cannot be shared

  const rides = await Ride.find({
    status: 'requested',
    expiresAt: { $gt: new Date() },
    vehicleType: driver.vehicle.type,
    ...(trip ? { shareable: true } : {}),
    'pickup.location': { $geoWithin: { $centerSphere: [here, NEARBY_KM / EARTH_KM] } },
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate('passenger', 'name rating ratingCount');

  // How many rides each requesting passenger has completed
  const done = await Ride.aggregate([
    { $match: { passenger: { $in: rides.map((r) => r.passenger._id) }, status: 'completed' } },
    { $group: { _id: '$passenger', n: { $sum: 1 } } },
  ]);
  const doneBy = Object.fromEntries(done.map((d) => [String(d._id), d.n]));

  let items = rides.map((r) => ({
    ...r.toObject(),
    pickupDistanceKm: distanceKm(here, r.pickup.location.coordinates),
    passengerRides: doneBy[String(r.passenger._id)] || 0,
    sharedMatch: null,
  }));

  if (trip) {
    const riders = trip.seatsTaken + 1; // people in the vehicle once she joins
    items = items
      .filter((r) =>
        checkJoin({
          trip: {
            shareable: trip.shareable,
            status: trip.status,
            vehicleType: trip.vehicleType,
            anchorPickup: trip.anchorPickup.location.coordinates,
            anchorDropoff: trip.anchorDropoff.location.coordinates,
          },
          seatsTaken: trip.seatsTaken,
          request: {
            vehicleType: r.vehicleType,
            shareable: r.shareable,
            pickup: r.pickup.location.coordinates,
            dropoff: r.dropoff.location.coordinates,
          },
          driverLocation: here,
        }).ok
      )
      .map((r) => ({ ...r, sharedMatch: { riders, baseFare: trip.baseFare, estimatedShare: previewShare(trip.baseFare, riders) } }))
      .sort((a, b) => a.pickupDistanceKm - b.pickupDistanceKm);
  }

  res.json({ requests: items });
};

export const getActiveRide = async (req, res) => {
  // With several passengers on one trip, the earliest one is returned first (full multi-passenger controls come next)
  const ride = await Ride.findOne({ driver: req.user._id, status: { $in: DRIVER_ACTIVE } })
    .sort({ createdAt: 1 })
    .populate('passenger', 'name phone rating ratingCount');
  if (!ride) return res.json({ ride: null });
  const out = ride.toObject();
  out.passengerRides = await Ride.countDocuments({ passenger: ride.passenger._id, status: 'completed' });
  res.json({ ride: out });
};
