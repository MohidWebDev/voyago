import Ride from '../src/models/Ride.js';
import { createRide } from '../src/controllers/rideController.js';
import { acceptRide } from '../src/controllers/acceptController.js';
import { suggestFare, distanceKm } from '../src/utils/fare.js';
import User from '../src/models/User.js';
import Trip from '../src/models/Trip.js';

const mkRes = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
let pass = 0, fail = 0;
const ok = (name, cond, extra='') => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name, extra); };

// ---- createRide ignores any client fare and prices on the server ----
let created = null;
Ride.findOne = () => null;
Ride.updateMany = async () => ({});
Ride.create = async (doc) => { created = doc; return { ...doc, _id: 'r1' }; };
User.find = () => ({ select: async () => [] });
const body = { pickup: { address: 'A', lat: 31.5204, lng: 74.3436 }, dropoff: { address: 'B', lat: 31.4721, lng: 74.4072 }, vehicleType: 'comfort', offeredFare: 1, fare: 1 };
let res = mkRes(); await createRide({ body, user: { _id: 'p1' } }, res);
const km = distanceKm([74.3436, 31.5204], [74.4072, 31.4721]);
ok('create: comfort ride stored with server fare', created.offeredFare === suggestFare('comfort', km) && created.suggestedFare === created.offeredFare, `(client sent 1, stored ${created.offeredFare})`);
ok('create: responds 201', res.code === 201);
ok('create: sharing allowed by default for a comfort ride', created.shareable === true);
res = mkRes(); await createRide({ body: { ...body, allowSharing: false }, user: { _id: 'p1' } }, res);
ok('create: passenger can opt out of sharing', created.shareable === false);
res = mkRes(); await createRide({ body: { ...body, vehicleType: 'bike' }, user: { _id: 'p1' } }, res);
ok('create: a bike ride is never shareable', created.shareable === false);
res = mkRes(); await createRide({ body: { ...body, vehicleType: 'rickshaw', allowSharing: 'yes' }, user: { _id: 'p1' } }, res);
ok('create: rickshaw shareable by default; odd values do not opt out', created.shareable === true);
res = mkRes(); await createRide({ body: { ...body, vehicleType: 'limo' }, user: { _id: 'p1' } }, res);
ok('create: unknown category rejected', res.code === 400);
res = mkRes(); await createRide({ body: { ...body, offeredFare: undefined }, user: { _id: 'p1' } }, res);
ok('create: works with no fare in the body', res.code === 201);

// ---- acceptRide ----
const driver = (type, online = true) => ({ _id: 'd1', isOnline: online, vehicle: { type } });
const calls = [];
let busy = false, candidate = { offeredFare: 667 }, winner = null;
Ride.findOne = (q) => ({ select: async () => { calls.push(['findOne', q]); return q.status === 'requested' ? candidate : (busy ? { _id: 'x' } : null); } });
// first call (busy check) is awaited directly, second returns a query with select()
Ride.findOne = (q) => {
  if (q.driver) return Promise.resolve(busy ? { _id: 'x' } : null);
  return { select: async () => { calls.push(['candidate', q]); return candidate; } };
};
let tripDoc = null;
Trip.findById = () => ({ select: async () => ({ baseFare: 556, capacity: 4 }) });
Trip.findOne = async () => null; // captain has no trip (legacy ride)
Trip.create = async (doc) => { tripDoc = doc; return doc; };
Ride.findOneAndUpdate = (q, update) => ({ select: async () => { calls.push(['update', q, update]); return winner ? { ...winner, _id: 'r1', passenger: 'p1', vehicleType: q.vehicleType, finalFare: update.finalFare, pickup: { address: 'A', location: { type: 'Point', coordinates: [74.3, 31.5] } }, dropoff: { address: 'B', location: { type: 'Point', coordinates: [74.4, 31.4] } }, populate: async () => {}, toObject() { return { _id: 'r1', finalFare: update.finalFare }; } } : null; } });
winner = { shareable: true };
res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('comfort') }, res);
const upd = calls.find(c => c[0] === 'update');
ok('accept: assigns with the ride\'s fixed fare', res.code === 200 && upd[2].finalFare === 667 && upd[2].status === 'accepted' && upd[2].driver === 'd1');
ok('accept: generates a 4-digit PIN and a share token', /^\d{4}$/.test(upd[2].startPin) && upd[2].shareToken.length === 24);
ok('accept: creates the trip the ride points to (base fare, capacity, shareable, anchors)',
  tripDoc && String(tripDoc._id) === String(upd[2].trip) && tripDoc.baseFare === 667 && tripDoc.capacity === 4 && tripDoc.shareable === true
  && tripDoc.driver === 'd1' && tripDoc.vehicleType === 'comfort' && tripDoc.anchorPickup.address === 'A' && tripDoc.anchorDropoff.address === 'B');
ok('accept: filter requires matching vehicle category + still requested + not expired', upd[1].vehicleType === 'comfort' && upd[1].status === 'requested' && upd[1].expiresAt.$gt instanceof Date);
res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('car', false) }, res);
ok('accept: offline captain refused', res.code === 400);
busy = true; res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('car') }, res);
ok('accept: captain already on a ride refused', res.code === 409); busy = false;
candidate = null; res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('car') }, res);
ok('accept: unavailable / wrong-category ride -> 409', res.code === 409); candidate = { offeredFare: 500 };
tripDoc = null; winner = null; res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('car') }, res);
ok('accept: lost the race -> 409 "another captain" and no trip is created', res.code === 409 && /another captain/i.test(res.body.message) && tripDoc === null);
// bikes and riders who opt out never make a shareable trip
winner = { shareable: true }; res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('bike') }, res);
ok('accept: a bike trip is never shareable (1 seat)', tripDoc.shareable === false && tripDoc.capacity === 1);
winner = { shareable: false }; res = mkRes(); await acceptRide({ params: { id: 'r1' }, user: driver('car') }, res);
ok('accept: passenger who opted out -> trip not shareable', tripDoc.shareable === false && tripDoc.capacity === 4);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
