import Ride from '../models/Ride.js';
import Offer from '../models/Offer.js';
import { emitToUser, emitToDrivers } from '../socket.js';
import { findNearbyDrivers } from '../utils/nearby.js';
import { expireStale, newExpiry } from '../utils/expiry.js';
import { VEHICLE_TYPES, distanceKm, suggestFare } from '../utils/fare.js';

const ACTIVE = ['requested', 'accepted', 'arrived', 'in_progress'];
const PEOPLE = [
  { path: 'driver', select: 'name phone rating ratingCount vehicle location' },
  { path: 'passenger', select: 'name phone rating ratingCount' },
];

const validPoint = (p) =>
  p &&
  typeof p.address === 'string' &&
  p.address.trim() &&
  Number.isFinite(p.lat) &&
  Number.isFinite(p.lng) &&
  Math.abs(p.lat) <= 90 &&
  Math.abs(p.lng) <= 180;

const toGeo = (p) => ({
  address: p.address.trim(),
  location: { type: 'Point', coordinates: [p.lng, p.lat] },
});

// Price estimates for every vehicle type for a given pickup/dropoff
export const estimate = (req, res) => {
  const { pickup, dropoff } = req.body;
  if (!validPoint(pickup) || !validPoint(dropoff))
    return res.status(400).json({ message: 'Valid pickup and dropoff are required' });
  const km = distanceKm([pickup.lng, pickup.lat], [dropoff.lng, dropoff.lat]);
  const fares = Object.fromEntries(VEHICLE_TYPES.map((t) => [t, suggestFare(t, km)]));
  // ~30 km/h average city speed
  res.json({ distanceKm: km, durationMin: Math.max(2, Math.round((km / 30) * 60)), fares });
};

export const createRide = async (req, res) => {
  const { pickup, dropoff, vehicleType, offeredFare } = req.body;
  if (!validPoint(pickup) || !validPoint(dropoff))
    return res.status(400).json({ message: 'Valid pickup and dropoff are required' });
  if (!VEHICLE_TYPES.includes(vehicleType))
    return res.status(400).json({ message: 'Invalid vehicle type' });
  const fare = Number(offeredFare);
  if (!Number.isFinite(fare) || fare < 50 || fare > 100000)
    return res.status(400).json({ message: 'Enter a fare between Rs 50 and Rs 100,000' });

  await expireStale({ passenger: req.user._id });
  if (await Ride.findOne({ passenger: req.user._id, status: { $in: ACTIVE } }))
    return res.status(409).json({ message: 'You already have an active ride' });

  const km = distanceKm([pickup.lng, pickup.lat], [dropoff.lng, dropoff.lat]);
  if (km < 0.2)
    return res.status(400).json({ message: 'Pickup and dropoff are too close' });

  const ride = await Ride.create({
    passenger: req.user._id,
    pickup: toGeo(pickup),
    dropoff: toGeo(dropoff),
    vehicleType,
    distanceKm: km,
    suggestedFare: suggestFare(vehicleType, km),
    offeredFare: Math.round(fare),
    expiresAt: newExpiry(),
  });
  // Let nearby online drivers with a matching vehicle know
  const drivers = await findNearbyDrivers(ride);
  drivers.forEach((d) => emitToUser(d._id, 'ride:new', { rideId: ride._id }));
  res.status(201).json({ ride });
};

// Ride as sent to the client: people populated, captain's trip count added, and the start PIN
// only for the passenger
export async function present(ride, { forDriver = false } = {}) {
  await ride.populate(PEOPLE);
  const out = ride.toObject();
  if (forDriver) {
    delete out.startPin;
    delete out.shareToken;
  }
  delete out.pinAttempts;
  if (ride.driver)
    out.driverTrips = await Ride.countDocuments({ driver: ride.driver._id, status: 'completed' });
  return out;
}

export const getActiveRide = async (req, res) => {
  await expireStale({ passenger: req.user._id });
  const ride = await Ride.findOne({ passenger: req.user._id, status: { $in: ACTIVE } }).select('+startPin');
  res.json({ ride: ride ? await present(ride) : null });
};

export const getRide = async (req, res) => {
  await expireStale({ _id: req.params.id });
  const ride = await Ride.findById(req.params.id).select('+startPin');
  if (!ride) return res.status(404).json({ message: 'Ride not found' });
  const uid = String(req.user._id);
  if (String(ride.passenger) !== uid && String(ride.driver) !== uid)
    return res.status(403).json({ message: 'Not your ride' });
  res.json({ ride: await present(ride, { forDriver: String(ride.driver) === uid }) });
};

export const cancelRide = async (req, res) => {
  const ride = await Ride.findOne({ _id: req.params.id, passenger: req.user._id });
  if (!ride) return res.status(404).json({ message: 'Ride not found' });
  if (!['requested', 'accepted', 'arrived'].includes(ride.status))
    return res.status(400).json({ message: 'This ride can no longer be cancelled' });
  ride.status = 'cancelled';
  ride.cancelledBy = 'passenger';
  await ride.save();

  const pending = await Offer.find({ ride: ride._id, status: 'pending' });
  await Offer.updateMany({ ride: ride._id, status: 'pending' }, { status: 'rejected' });
  pending.forEach((o) => emitToUser(o.driver, 'offer:rejected', { rideId: ride._id }));
  emitToDrivers('ride:removed', { rideId: ride._id });
  if (ride.driver) emitToUser(ride.driver, 'ride:cancelled', { rideId: ride._id });
  emitToUser(ride.passenger, 'ride:updated', { rideId: ride._id });
  res.json({ ride });
};

// Passenger: raise the offered fare on a request that is still open (restarts the 5-minute window)
export const raiseFare = async (req, res) => {
  const fare = Math.round(Number(req.body.offeredFare));
  if (!Number.isFinite(fare) || fare < 50 || fare > 100000)
    return res.status(400).json({ message: 'Enter a fare between Rs 50 and Rs 100,000' });

  const ride = await Ride.findOneAndUpdate(
    { _id: req.params.id, passenger: req.user._id, status: 'requested', offeredFare: { $lt: fare } },
    { offeredFare: fare, expiresAt: newExpiry() },
    { new: true }
  );
  if (!ride)
    return res.status(409).json({ message: 'The offer can only be raised on an open request' });

  // Nearby captains reload their request lists and see the higher fare
  const drivers = await findNearbyDrivers(ride);
  drivers.forEach((d) => emitToUser(d._id, 'ride:new', { rideId: ride._id }));
  res.json({ ride });
};
