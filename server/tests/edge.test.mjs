import Ride from '../src/models/Ride.js';
import Trip from '../src/models/Trip.js';
import { rideLeftTrip } from '../src/utils/tripState.js';
import { freshLocation, MAX_LOCATION_AGE_MS } from '../src/utils/location.js';
import { cancelRide } from '../src/controllers/rideController.js';
import { driverCancel } from '../src/controllers/tripController.js';
import { acceptRide } from '../src/controllers/acceptController.js';
import { getRequests } from '../src/controllers/driverController.js';
import { track } from '../src/controllers/trackController.js';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name, extra); };
const mkRes = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
const chain = (result) => { const q = { select: () => q, sort: () => q, limit: () => q, populate: () => q, then: (a, b) => Promise.resolve(result).then(a, b) }; return q; };

// ---------- a small in-memory trip ----------
const w = { trip: null, rides: [] };
const place = (c, a = 'x') => ({ address: a, location: { type: 'Point', coordinates: c } });
const mk = (id, status, over = {}) => ({ _id: id, trip: 't1', passenger: 'p' + id, status, createdAt: new Date(2026, 0, 1, 10, Number(id.slice(1))), offeredFare: 556, finalFare: 556, pickup: place([74.35, 31.51], 'pick ' + id), dropoff: place([74.4, 31.47], 'drop ' + id), ...over });
const setup = (rides, tripOver = {}) => {
  w.rides = rides;
  w.trip = { _id: 't1', status: 'active', anchorRide: 'r1', baseFare: 556, startedCount: 0, seatsTaken: rides.filter((r) => ['accepted', 'arrived', 'in_progress'].includes(r.status)).length, capacity: 4, ...tripOver };
};
const fare = (id) => w.rides.find((r) => r._id === id).finalFare;
const live = ['accepted', 'arrived', 'in_progress'];
Trip.findById = async () => w.trip;
Trip.updateOne = async (q, u) => {
  const t = w.trip;
  if (q.seatsTaken && !(t.seatsTaken > 0)) return {};
  if ('startedCount' in q && q.startedCount !== t.startedCount) return {};
  if (q.status && q.status !== t.status) return {};
  if (u.$inc) t.seatsTaken += u.$inc.seatsTaken; else Object.assign(t, u);
  return {};
};
const statusOk = (st, v) => (typeof st === 'string' ? st === v : st.$in.includes(v));
Ride.find = (q) => chain(w.rides.filter((r) => r.trip === q.trip && statusOk(q.status, r.status) && (!q._id?.$ne || r._id !== q._id.$ne)));
Ride.findOne = (q) => { const m = w.rides.filter((r) => r.trip === q.trip && statusOk(q.status, r.status)).sort((a, b) => a.createdAt - b.createdAt); return chain(m[0] || null); };
Ride.countDocuments = async (q) => w.rides.filter((r) => r.trip === q.trip && statusOk(q.status, r.status) && (!q._id?.$ne || r._id !== q._id.$ne)).length;
Ride.bulkWrite = async (ops) => { ops.forEach((o) => { const r = w.rides.find((x) => x._id === o.updateOne.filter._id); Object.assign(r, o.updateOne.update.$set); }); };
const leave = async (id, status) => { const r = w.rides.find((x) => x._id === id); r.status = status; await rideLeftTrip('t1', status === 'cancelled' ? { cancelled: id } : {}); };

// ===== someone leaves: estimates for the people still waiting are refreshed =====
setup([mk('r1', 'in_progress', { finalFare: 556, shareCount: 1 }), mk('r2', 'accepted', { finalFare: 185, shareCount: 3 }), mk('r3', 'accepted', { finalFare: 185, shareCount: 3 })], { startedCount: 1 });
await leave('r2', 'cancelled');
ok('cancel: a waiting joiner cancels -> her seat is freed', w.trip.seatsTaken === 2);
ok('cancel: the remaining waiting rider\'s estimate goes up (3 riders -> 2 riders: 185 -> 278)', fare('r3') === 278 && w.rides.find((r) => r._id === 'r3').shareCount === 2);
ok('cancel: the rider already on board is NOT charged differently (still the whole fare)', fare('r1') === 556 && w.rides[0].shareCount === 1);
ok('cancel: the trip stays open', w.trip.status === 'active');

setup([mk('r1', 'in_progress', { shareIndex: 0, finalFare: 278, shareCount: 2 }), mk('r2', 'in_progress', { shareIndex: 1, finalFare: 278, shareCount: 2 }), mk('r3', 'arrived', { finalFare: 185 })], { startedCount: 2 });
await leave('r1', 'completed');
ok('drop-off: a rider dropped off frees her seat; she keeps what she paid', w.trip.seatsTaken === 2 && fare('r1') === 278);
ok('drop-off: riders still on board are not re-priced', fare('r2') === 278);
ok('drop-off: the waiting rider\'s estimate is refreshed for the people now in the car (2 -> 278)', fare('r3') === 278);

// ===== the first passenger cancels =====
setup([mk('r1', 'accepted'), mk('r2', 'arrived', { offeredFare: 480, finalFare: 240, pickup: place([74.352, 31.512], 'P2 pickup'), dropoff: place([74.401, 31.471], 'P2 drop') }), mk('r3', 'accepted', { offeredFare: 500, finalFare: 250 })]);
await leave('r1', 'cancelled');
ok('anchor cancels before anyone started: trip is rebuilt on the earliest remaining rider (her own fare 480)', w.trip.anchorRide === 'r2' && w.trip.baseFare === 480 && w.trip.anchorPickup.address === 'P2 pickup' && w.trip.anchorDropoff.address === 'P2 drop');
ok('   ...and the trip stays open and shareable', w.trip.status === 'active' && w.trip.shareable === true);
ok('   ...riders\' estimates use the new base: 480 shared by 2 -> 240', fare('r2') === 240 && fare('r3') === 240);

setup([mk('r1', 'accepted'), mk('r2', 'arrived', { offeredFare: 480 })]);
await leave('r1', 'cancelled');
ok('anchor cancels, only one other rider: she is now charged her own fare (480), not the cancelled passenger\'s 556', w.trip.baseFare === 480 && fare('r2') === 480);

setup([mk('r1', 'accepted'), mk('r2', 'in_progress', { shareIndex: 0, finalFare: 556, offeredFare: 480 })], { startedCount: 1 });
await leave('r1', 'cancelled');
ok('anchor cancels AFTER a rider has started: fare and route stay locked', w.trip.anchorRide === 'r1' && w.trip.baseFare === 556 && fare('r2') === 556);

setup([mk('r1', 'accepted'), mk('r2', 'arrived', { offeredFare: 480 })]);
await leave('r2', 'cancelled');
ok('a joiner (not the anchor) cancels: trip keeps its anchor and fare', w.trip.anchorRide === 'r1' && w.trip.baseFare === 556);

setup([mk('r1', 'accepted'), mk('r2', 'arrived', { offeredFare: 480, createdAt: new Date(2026, 0, 1, 10, 30) }), mk('r3', 'accepted', { offeredFare: 400, createdAt: new Date(2026, 0, 1, 10, 5) })]);
await leave('r1', 'cancelled');
ok('re-anchoring picks whoever booked first, not who is closest', w.trip.anchorRide === 'r3' && w.trip.baseFare === 400);

// ===== everyone leaves =====
setup([mk('r1', 'accepted')]);
await leave('r1', 'cancelled');
ok('the only rider cancels -> trip cancelled, nothing to re-price', w.trip.status === 'cancelled' && w.trip.seatsTaken === 0);
setup([mk('r1', 'in_progress', { finalFare: 556 })], { startedCount: 1 });
await leave('r1', 'completed');
ok('the last rider is dropped off -> trip completed', w.trip.status === 'completed');
ok('a ride with no trip is ignored', (await rideLeftTrip(undefined)) === undefined);

// ===== controllers pass the cancelled ride through =====
setup([mk('r1', 'accepted'), mk('r2', 'arrived', { offeredFare: 480 })]);
const r1doc = { ...w.rides[0], async save() { w.rides[0].status = 'cancelled'; } };
Object.defineProperty(r1doc, 'status', { get: () => w.rides[0].status, set: (v) => { w.rides[0].status = v; } });
let rs = mkRes();
Ride.findOne = (q) => (q._id === 'r1' && q.passenger ? Promise.resolve(r1doc) : chain(w.rides.filter((r) => r.trip === q.trip && statusOk(q.status, r.status)).sort((a, b) => a.createdAt - b.createdAt)[0] || null));
await cancelRide({ params: { id: 'r1' }, user: { _id: 'pr1' } }, rs);
ok('passenger cancel: first passenger leaves -> trip re-based on the next rider', rs.code === 200 && w.trip.anchorRide === 'r2' && w.trip.baseFare === 480);

setup([mk('r1', 'accepted'), mk('r2', 'arrived', { offeredFare: 480 })]);
Ride.findOneAndUpdate = async () => { w.rides[0].status = 'cancelled'; return { ...w.rides[0] }; };
rs = mkRes();
await driverCancel({ params: { id: 'r1' }, user: { _id: 'd1' } }, rs);
ok('captain cancel: she cancels the first passenger -> trip re-based on the next rider', rs.code === 200 && w.trip.anchorRide === 'r2' && w.trip.baseFare === 480);

// ===== a stale captain position is never used to match riders =====
const now = Date.now();
ok('location: a position from 30 s ago is used', JSON.stringify(freshLocation({ location: { coordinates: [1, 2] }, locationAt: new Date(now - 30000) }, now)) === '[1,2]');
ok('location: a position older than 2 minutes is ignored', freshLocation({ location: { coordinates: [1, 2] }, locationAt: new Date(now - MAX_LOCATION_AGE_MS - 1000) }, now) === null);
ok('location: no timestamp or no position -> unknown', freshLocation({ location: { coordinates: [1, 2] } }, now) === null && freshLocation({ locationAt: new Date(now) }, now) === null && freshLocation(null, now) === null);

const P = [74.3436, 31.5204], D = [74.4072, 31.4721];
const east = (o, km) => [o[0] + km / (111.32 * Math.cos((o[1] * Math.PI) / 180)), o[1]];
const tripDoc = { _id: 't1', driver: 'd1', status: 'active', shareable: true, vehicleType: 'car', capacity: 4, seatsTaken: 1, baseFare: 550, anchorPickup: place(P), anchorDropoff: place(D) };
const near = { _id: 'r9', status: 'requested', vehicleType: 'car', shareable: true, passenger: { _id: 'p9' }, pickup: place(east(P, 0.4)), dropoff: place(east(D, 0.3)), offeredFare: 480, toObject() { return { _id: 'r9', shareable: true, vehicleType: 'car', pickup: this.pickup, dropoff: this.dropoff }; } };
const stale = { _id: 'd1', isOnline: true, vehicle: { type: 'car' }, location: { coordinates: east(P, 0.3) }, locationAt: new Date(now - 10 * 60000) };
const fresh = { ...stale, locationAt: new Date() };
Ride.findOne = (q) => (q.driver ? Promise.resolve({ _id: 'busy' }) : chain(near));
Trip.findOne = async () => tripDoc;
Ride.find = () => chain([near]);
Ride.aggregate = async () => [];
rs = mkRes(); await getRequests({ user: stale }, rs);
ok('stale captain: she is not offered shared riders', rs.body.requests.length === 0);
rs = mkRes(); await getRequests({ user: fresh }, rs);
ok('fresh captain: she is offered the rider', rs.body.requests.length === 1 && rs.body.requests[0].sharedMatch);
rs = mkRes(); await acceptRide({ params: { id: 'r9' }, user: stale }, rs);
ok('stale captain: cannot add a rider to her trip (clear message)', rs.code === 409 && /location is not available/i.test(rs.body.message));

// ===== the family tracking link =====
let tracked = { status: 'in_progress', trip: 't1', _id: 'r1', passenger: { name: 'Fatima Zahra' }, pickup: place([74.3, 31.5]), dropoff: place([74.4, 31.4]), driver: { name: 'Sadia', vehicle: {}, location: { coordinates: [74.31, 31.51] } } };
Ride.findOne = () => chain(tracked);
Ride.countDocuments = async () => 2;
rs = mkRes(); await track({ params: { token: 'abc' } }, rs);
ok('tracking: family sees how many other riders are on board, as a number only', rs.body.othersOnBoard === 2 && !JSON.stringify(rs.body).includes('p') === false && !('coRiders' in rs.body));
ok('tracking: no names or details of the other riders are included', !/Ayesha|Zainab|phone/i.test(JSON.stringify(rs.body)) && rs.body.passengerName === 'Fatima');
tracked = { ...tracked, status: 'completed' };
rs = mkRes(); await track({ params: { token: 'abc' } }, rs);
ok('tracking: once her ride is over nothing about others or the captain is shown', rs.body.othersOnBoard === 0 && rs.body.driver === null);
tracked = { ...tracked, status: 'in_progress', trip: undefined };
rs = mkRes(); await track({ params: { token: 'abc' } }, rs);
ok('tracking: a solo ride shows 0 others', rs.body.othersOnBoard === 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
