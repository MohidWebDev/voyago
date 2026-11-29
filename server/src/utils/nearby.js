import User from '../models/User.js';

export const NEARBY_KM = 5;
export const EARTH_KM = 6378.1;

// Online drivers with the right vehicle within NEARBY_KM of a ride's pickup
export const findNearbyDrivers = (ride) =>
  User.find({
    role: 'driver',
    isOnline: true,
    'vehicle.type': ride.vehicleType,
    location: {
      $geoWithin: { $centerSphere: [ride.pickup.location.coordinates, NEARBY_KM / EARTH_KM] },
    },
  }).select('_id');
