import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';

// Rides that still hold a seat in the vehicle
export const SEAT_STATUSES = ['accepted', 'arrived', 'in_progress'];

// A passenger left the vehicle (dropped off or cancelled): free her seat
export const releaseSeat = (tripId) =>
  tripId ? Trip.updateOne({ _id: tripId, seatsTaken: { $gt: 0 } }, { $inc: { seatsTaken: -1 } }) : null;

// Close the trip once no ride in it is still active, so nobody can join a trip that is over
export async function closeTripIfDone(tripId) {
  if (!tripId) return;
  const live = await Ride.countDocuments({ trip: tripId, status: { $in: SEAT_STATUSES } });
  if (live > 0) return;
  const completed = await Ride.countDocuments({ trip: tripId, status: 'completed' });
  await Trip.updateOne({ _id: tripId, status: 'active' }, { status: completed > 0 ? 'completed' : 'cancelled' });
}

// Call after any ride in a trip is finished or cancelled
export async function rideLeftTrip(tripId) {
  await releaseSeat(tripId);
  await closeTripIfDone(tripId);
}
