import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';
import { emitToUser } from '../socket.js';
import { recalculateShares } from './fareSplit.js';

// Rides that still hold a seat in the vehicle
export const SEAT_STATUSES = ['accepted', 'arrived', 'in_progress'];

// A passenger left the vehicle (dropped off or cancelled): free her seat
export const releaseSeat = (tripId) =>
  tripId ? Trip.updateOne({ _id: tripId, seatsTaken: { $gt: 0 } }, { $inc: { seatsTaken: -1 } }) : null;

// Close the trip once no ride in it is still active, so nobody can join a trip that is over
export async function closeTripIfDone(tripId) {
  if (!tripId) return false;
  const live = await Ride.countDocuments({ trip: tripId, status: { $in: SEAT_STATUSES } });
  if (live > 0) return false;
  const completed = await Ride.countDocuments({ trip: tripId, status: 'completed' });
  await Trip.updateOne({ _id: tripId, status: 'active' }, { status: completed > 0 ? 'completed' : 'cancelled' });
  return true;
}

// The first passenger cancelled before anyone had started: the trip is no longer built on her ride.
// Rebuild it on the earliest passenger still waiting (her fare is the new base fare, her route the new anchors).
// Once any passenger has started, the fare and route are locked and nothing changes.
export async function reanchorIfNeeded(tripId, cancelledRideId) {
  const trip = await Trip.findById(tripId);
  if (!trip || trip.status !== 'active') return false;
  if (String(trip.anchorRide) !== String(cancelledRideId) || trip.startedCount !== 0) return false;
  const next = await Ride.findOne({ trip: tripId, status: { $in: ['accepted', 'arrived'] } })
    .sort({ createdAt: 1 })
    .select('offeredFare pickup dropoff');
  if (!next) return false;
  await Trip.updateOne(
    { _id: tripId, startedCount: 0 },
    { anchorRide: next._id, baseFare: next.offeredFare, anchorPickup: next.pickup, anchorDropoff: next.dropoff, shareable: true }
  );
  return true;
}

// Call after any ride in a trip is dropped off or cancelled. Frees her seat, closes the trip if it is over,
// re-bases it if the first passenger cancelled early, and refreshes everyone's fare (estimates change when
// the number of people in the vehicle changes). `cancelled` is the ride's id when she cancelled.
export async function rideLeftTrip(tripId, { cancelled } = {}) {
  if (!tripId) return;
  await releaseSeat(tripId);
  if (cancelled) await reanchorIfNeeded(tripId, cancelled);
  if (await closeTripIfDone(tripId)) return;
  // Only passengers still waiting get a new estimate; passengers on board keep the fare they were told
  const updated = await recalculateShares(tripId, { onBoard: false });
  updated.forEach((r) => emitToUser(r.passenger, 'ride:updated', { rideId: r._id, fareChanged: true }));
}
