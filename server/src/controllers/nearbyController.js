import Ride from '../models/Ride.js';
import User from '../models/User.js';
import { NEARBY_KM, EARTH_KM } from '../utils/nearby.js';
import { VEHICLE_TYPES, distanceKm } from '../utils/fare.js';
import { DRIVER_ACTIVE } from './driverController.js';

const etaMin = (km) => Math.max(1, Math.round((km / 25) * 60)); // ~25 km/h in city traffic

// Free captains around a pickup point: map markers, per-vehicle ETA and the closest captain
export const nearby = async (req, res) => {
  const { lat, lng } = req.body;
  if (!Number.isFinite(lat) || !Number.isFinite(lng))
    return res.status(400).json({ message: 'Valid location required' });

  const busy = await Ride.distinct('driver', { status: { $in: DRIVER_ACTIVE } });
  const found = await User.find({
    role: 'driver',
    isOnline: true,
    _id: { $nin: busy },
    location: { $geoWithin: { $centerSphere: [[lng, lat], NEARBY_KM / EARTH_KM] } },
  })
    .select('name rating ratingCount vehicle location')
    .limit(50);

  const list = found
    .map((d) => ({ d, km: distanceKm([lng, lat], d.location.coordinates) }))
    .sort((a, b) => a.km - b.km);

  const byType = Object.fromEntries(VEHICLE_TYPES.map((t) => [t, { count: 0, etaMin: null }]));
  for (const { d, km } of list) {
    const slot = byType[d.vehicle?.type];
    if (!slot) continue;
    slot.count += 1;
    if (slot.etaMin == null) slot.etaMin = etaMin(km); // list is sorted, so the first is the closest
  }

  let nearest = null;
  if (list[0]) {
    const { d, km } = list[0];
    nearest = {
      name: d.name,
      rating: d.rating,
      vehicle: d.vehicle,
      etaMin: etaMin(km),
      trips: await Ride.countDocuments({ driver: d._id, status: 'completed' }),
    };
  }

  res.json({
    drivers: list.map(({ d, km }) => ({
      id: d._id,
      lat: d.location.coordinates[1],
      lng: d.location.coordinates[0],
      vehicleType: d.vehicle?.type,
      name: d.name,
      etaMin: etaMin(km),
    })),
    byType,
    nearest,
  });
};
