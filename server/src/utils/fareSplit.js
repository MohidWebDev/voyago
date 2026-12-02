import Ride from '../models/Ride.js';
import Trip from '../models/Trip.js';
import { splitFare, previewShare } from './sharing.js';

// Recalculates what every passenger in a trip pays. Called whenever the rider starts a ride.
//  - Passengers on board (rides in progress) split the trip's base fare equally, in the order they started
//    (the earliest passengers pay the spare rupee). Their fare is final from this moment.
//  - Passengers still to be picked up get an estimate: the base fare shared between everyone in the vehicle.
//  - Passengers already dropped off are left alone: they have paid.
// Pass `{ onBoard: false }` when someone LEAVES (drop-off or cancel): only the estimates of passengers still
// waiting are refreshed, and passengers already on board keep the fare they were told.
// Returns the rides that were updated, so their passengers can be notified.
export async function recalculateShares(tripId, { onBoard: resplit = true } = {}) {
  const trip = await Trip.findById(tripId);
  if (!trip) return [];

  const onBoard = [...((await Ride.find({ trip: tripId, status: 'in_progress' }).select('passenger shareIndex')) || [])];
  onBoard.sort((a, b) => (a.shareIndex ?? Infinity) - (b.shareIndex ?? Infinity));
  const waiting = (await Ride.find({ trip: tripId, status: { $in: ['accepted', 'arrived'] } }).select('passenger')) || [];

  const ops = [];
  if (resplit && onBoard.length) {
    const shares = splitFare(trip.baseFare, onBoard.length);
    onBoard.forEach((r, i) => ops.push({
      updateOne: { filter: { _id: r._id, status: 'in_progress' }, update: { $set: { finalFare: shares[i], shareCount: onBoard.length } } },
    }));
  }
  if (waiting.length) {
    const riders = Math.max(trip.seatsTaken || 1, 1);
    const estimate = previewShare(trip.baseFare, riders);
    waiting.forEach((r) => ops.push({
      updateOne: { filter: { _id: r._id, status: { $in: ['accepted', 'arrived'] } }, update: { $set: { finalFare: estimate, shareCount: riders } } },
    }));
  }
  if (ops.length) await Ride.bulkWrite(ops);
  return [...(resplit ? onBoard : []), ...waiting];
}
