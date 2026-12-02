import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';
import Rating from '../models/Rating.js';
import { checkJoin, previewShare } from '../utils/sharing.js';
import { freshLocation } from '../utils/location.js';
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
    driver.locationAt = new Date();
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
          driverLocation: freshLocation(driver),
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

// The captain's current trip with every passenger on it, for the multi-passenger screen.
// A trip stays here until every passenger has been dropped off AND her cash confirmed, so the captain
// can still confirm cash and rate each passenger after the last drop-off. Solo trips that finished
// are handled by the ride-completed page instead and are not returned.
// For a ride that has no trip (older data) the single ride is returned with `trip: null`.
export const getTrip = async (req, res) => {
  const driverId = req.user._id;
  const latest = await Ride.findOne({
    driver: driverId,
    trip: { $exists: true },
    $or: [{ status: { $in: DRIVER_ACTIVE } }, { status: 'completed', collectedAt: { $exists: false } }],
  }).sort({ createdAt: -1 }).select('trip');

  let trip = null;
  let rides = [];
  if (latest) {
    trip = await Trip.findById(latest.trip);
    rides = await Ride.find({ trip: latest.trip, status: { $ne: 'cancelled' } })
      .sort({ createdAt: 1 })
      .populate('passenger', 'name phone rating ratingCount');
    const everyone = await Ride.countDocuments({ trip: latest.trip }); // including cancelled riders
    const active = rides.some((r) => DRIVER_ACTIVE.includes(r.status));
    const unsettled = rides.some((r) => r.status === 'completed' && !r.collectedAt);
    if ((!active && !unsettled) || (!active && everyone < 2)) { trip = null; rides = []; }
  } else {
    const legacy = await Ride.findOne({ driver: driverId, status: { $in: DRIVER_ACTIVE } })
      .sort({ createdAt: 1 })
      .populate('passenger', 'name phone rating ratingCount');
    if (legacy) rides = [legacy];
  }
  if (!rides.length) return res.json({ trip: null, rides: [] });

  const ids = rides.map((r) => r._id);
  const [done, rated] = await Promise.all([
    Ride.aggregate([
      { $match: { passenger: { $in: rides.map((r) => r.passenger._id) }, status: 'completed' } },
      { $group: { _id: '$passenger', n: { $sum: 1 } } },
    ]),
    Rating.find({ from: driverId, ride: { $in: ids } }).select('ride'),
  ]);
  const doneBy = Object.fromEntries(done.map((d) => [String(d._id), d.n]));
  res.json({
    trip: trip ? trip.toObject() : null,
    rides: rides.map((r) => {
      const o = r.toObject();
      delete o.shareToken; // the captain does not need the family tracking link
      delete o.pinAttempts;
      o.passengerRides = doneBy[String(r.passenger._id)] || 0;
      o.rated = (rated || []).some((x) => String(x.ride) === String(r._id));
      return o;
    }),
  });
};

// Captain: she has received the cash from every passenger who was dropped off
export const finishTrip = async (req, res) => {
  const result = await Ride.updateMany(
    { trip: req.params.id, driver: req.user._id, status: 'completed', collectedAt: { $exists: false } },
    { $set: { collectedAt: new Date() } }
  );
  res.json({ ok: true, updated: result.modifiedCount ?? 0 });
};
