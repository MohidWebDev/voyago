import Ride from '../models/Ride.js';
import Offer from '../models/Offer.js';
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

// Open ride requests near the driver, matching their vehicle type
export const getRequests = async (req, res) => {
  const driver = req.user;
  if (!driver.isOnline || !driver.location?.coordinates) return res.json({ requests: [] });
  const here = driver.location.coordinates;

  const rides = await Ride.find({
    status: 'requested',
    expiresAt: { $gt: new Date() },
    vehicleType: driver.vehicle.type,
    'pickup.location': { $geoWithin: { $centerSphere: [here, NEARBY_KM / EARTH_KM] } },
  })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate('passenger', 'name rating ratingCount');

  const offers = await Offer.find({ driver: driver._id, ride: { $in: rides.map((r) => r._id) } });
  const byRide = Object.fromEntries(offers.map((o) => [String(o.ride), o]));

  // How many rides each requesting passenger has completed
  const done = await Ride.aggregate([
    { $match: { passenger: { $in: rides.map((r) => r.passenger._id) }, status: 'completed' } },
    { $group: { _id: '$passenger', n: { $sum: 1 } } },
  ]);
  const doneBy = Object.fromEntries(done.map((d) => [String(d._id), d.n]));

  res.json({
    requests: rides.map((r) => ({
      ...r.toObject(),
      pickupDistanceKm: distanceKm(here, r.pickup.location.coordinates),
      myOffer: byRide[String(r._id)] || null,
      passengerRides: doneBy[String(r.passenger._id)] || 0,
    })),
  });
};

export const getActiveRide = async (req, res) => {
  const ride = await Ride.findOne({ driver: req.user._id, status: { $in: DRIVER_ACTIVE } })
    .populate('passenger', 'name phone rating ratingCount');
  if (!ride) return res.json({ ride: null });
  const out = ride.toObject();
  out.passengerRides = await Ride.countDocuments({ passenger: ride.passenger._id, status: 'completed' });
  res.json({ ride: out });
};
