import Ride from '../models/Ride.js';

// Public live-tracking view for family (no login, reached through the unguessable share token)
export const track = async (req, res) => {
  const ride = await Ride.findOne({ shareToken: String(req.params.token) })
    .populate('driver', 'name vehicle location')
    .populate('passenger', 'name');
  if (!ride) return res.status(404).json({ message: 'Tracking link not found' });

  const live = ['accepted', 'arrived', 'in_progress'].includes(ride.status);
  // Family can see that the ride is shared and how many other women are on board, never who they are
  const others = ride.trip && live
    ? await Ride.countDocuments({ trip: ride.trip, _id: { $ne: ride._id }, status: { $in: ['accepted', 'arrived', 'in_progress'] } })
    : 0;
  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const loc = ride.driver?.location?.coordinates;
  res.json({
    status: ride.status,
    passengerName: ride.passenger.name.split(' ')[0],
    othersOnBoard: others,
    pickup: { address: ride.pickup.address, lat: plat, lng: plng },
    dropoff: { address: ride.dropoff.address, lat: dlat, lng: dlng },
    // Captain details and position are only shared while the trip is active
    driver: live && ride.driver
      ? {
          name: ride.driver.name,
          vehicle: ride.driver.vehicle,
          location: loc ? { lat: loc[1], lng: loc[0] } : null,
        }
      : null,
  });
};
