// Rules for shared rides. Everything here is a plain function (no database), so it is easy to test.
//
// How sharing works:
//  - The first passenger's ride creates the trip. Her fare is the trip's base fare and her pickup and
//    drop-off are its anchors.
//  - Another passenger can join while she is within SHARE_RADIUS_KM of both anchors, a seat is free,
//    and the rider is still within RIDER_NEAR_KM of her pickup.
//  - When the rider starts a joiner's ride, the base fare is split equally between every passenger
//    who has started, and each passenger's share is updated.
import { straightKm } from './fare.js';

export const SHARE_RADIUS_KM = 3; // how far a joiner's pickup and drop-off may be from the first passenger's
export const RIDER_NEAR_KM = 3; // how close the rider must be to a joiner's pickup to take her on

// Passenger seats per vehicle category. A bike or scooty carries one passenger, so it is never shared.
export const CAPACITY = { car: 4, comfort: 4, rickshaw: 3, bike: 1 };

export const seatsFor = (vehicleType) => CAPACITY[vehicleType] ?? 1;
export const canShare = (vehicleType) => seatsFor(vehicleType) > 1;

// Splits `total` (whole rupees) between `count` passengers. The shares always add up to exactly `total`:
// each passenger pays the rounded-down amount and the earliest passengers each pay one extra rupee to cover
// the remainder. Example: 550 between 3 passengers gives [184, 183, 183].
export function splitFare(total, count) {
  if (!Number.isInteger(total) || total < 0) throw new RangeError('total must be a whole number of rupees');
  if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be a whole number of 1 or more');
  const base = Math.floor(total / count);
  const extra = total % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}

// What the passenger at position `index` (0 = started first) pays when `count` passengers are sharing.
export const shareAt = (total, count, index) => splitFare(total, count)[index];

// Is `point` within SHARE_RADIUS_KM of `anchor`? Both are [lng, lat].
export const withinRadius = (point, anchor, km = SHARE_RADIUS_KM) => straightKm(point, anchor) <= km;

// Can a new passenger join this trip? Returns { ok: true } or { ok: false, reason }.
//   trip:           { shareable, status, vehicleType, anchorPickup: [lng,lat], anchorDropoff: [lng,lat] }
//   seatsTaken:     passengers currently holding a seat in the trip
//   request:        { vehicleType, shareable, pickup: [lng,lat], dropoff: [lng,lat] } of the new passenger
//   driverLocation: the rider's live [lng,lat], or null if unknown
export function checkJoin({ trip, seatsTaken, request, driverLocation }) {
  if (!trip || trip.status !== 'active') return { ok: false, reason: 'trip_closed' };
  if (!trip.shareable) return { ok: false, reason: 'not_shareable' };
  if (request.shareable !== true) return { ok: false, reason: 'rider_not_sharing' };
  if (trip.vehicleType !== request.vehicleType) return { ok: false, reason: 'wrong_category' };
  if (seatsTaken >= seatsFor(trip.vehicleType)) return { ok: false, reason: 'full' };
  if (!withinRadius(request.pickup, trip.anchorPickup)) return { ok: false, reason: 'pickup_too_far' };
  if (!withinRadius(request.dropoff, trip.anchorDropoff)) return { ok: false, reason: 'dropoff_too_far' };
  if (!driverLocation) return { ok: false, reason: 'captain_location_unknown' };
  if (!withinRadius(driverLocation, request.pickup, RIDER_NEAR_KM)) return { ok: false, reason: 'captain_too_far' };
  return { ok: true };
}

// Estimate shown before a joiner's ride starts: what the last passenger pays if `passengers` people share the
// base fare. It becomes final when the rider starts her ride.
export const previewShare = (baseFare, riders) => shareAt(baseFare, riders, riders - 1);

// Messages for the reasons checkJoin can give (shown to the rider when she cannot take a passenger)
export const JOIN_MESSAGES = {
  trip_closed: 'Your current trip has already ended.',
  not_shareable: 'The first passenger on this trip did not choose to share.',
  rider_not_sharing: 'This passenger did not choose to share her ride.',
  wrong_category: 'This request is for a different vehicle category.',
  full: 'Your vehicle is full.',
  pickup_too_far: `This pickup is more than ${SHARE_RADIUS_KM} km from your first passenger's pickup.`,
  dropoff_too_far: `This drop-off is more than ${SHARE_RADIUS_KM} km from your first passenger's drop-off.`,
  captain_location_unknown: 'Your location is not available. Check that location sharing is on.',
  captain_too_far: `You are more than ${RIDER_NEAR_KM} km from this pickup.`,
};
