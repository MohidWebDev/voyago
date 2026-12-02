import { splitFare, shareAt, seatsFor, canShare, withinRadius, checkJoin, CAPACITY, SHARE_RADIUS_KM } from '../src/utils/sharing.js';
import { straightKm, distanceKm } from '../src/utils/fare.js';
import Trip from '../src/models/Trip.js';
import Ride from '../src/models/Ride.js';
import { buildData } from '../src/seedData.js';
import User from '../src/models/User.js';
import Rating from '../src/models/Rating.js';
import mongoose from 'mongoose';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name, extra); };
const throws = (fn) => { try { fn(); return false; } catch (e) { return e instanceof RangeError; } };
const sum = (a) => a.reduce((x, y) => x + y, 0);

// ---------------- fare split ----------------
ok('split: one rider pays everything', JSON.stringify(splitFare(550, 1)) === '[550]');
ok('split: 550 between 2 riders = 275 each', JSON.stringify(splitFare(550, 2)) === '[275,275]');
ok('split: 550 between 3 = 184 + 183 + 183, earliest pays the extra rupee', JSON.stringify(splitFare(550, 3)) === '[184,183,183]');
ok('split: 550 between 4 = 138 + 138 + 137 + 137', JSON.stringify(splitFare(550, 4)) === '[138,138,137,137]');
let allExact = true, evenEnough = true, orderOk = true;
for (let total = 0; total <= 2500; total++) for (let n = 1; n <= 4; n++) {
  const s = splitFare(total, n);
  if (sum(s) !== total || s.length !== n) allExact = false;
  if (Math.max(...s) - Math.min(...s) > 1) evenEnough = false;
  if (s.some((v, i) => i > 0 && v > s[i - 1])) orderOk = false;
}
ok('split: shares always add up to the exact total (every fare 0-2500, 1-4 riders)', allExact);
ok('split: shares never differ by more than Rs 1', evenEnough);
ok('split: earlier riders never pay less than later ones', orderOk);
ok('split: shareAt matches the split', shareAt(550, 3, 0) === 184 && shareAt(550, 3, 2) === 183);
ok('split: rejects bad input', throws(() => splitFare(550, 0)) && throws(() => splitFare(550, 2.5)) && throws(() => splitFare(-1, 2)) && throws(() => splitFare(550.5, 2)));

// ---------------- capacity ----------------
ok('capacity: car 4, comfort 4, rickshaw 3, bike 1', CAPACITY.car === 4 && CAPACITY.comfort === 4 && CAPACITY.rickshaw === 3 && CAPACITY.bike === 1);
ok('capacity: bike cannot be shared, others can', !canShare('bike') && canShare('car') && canShare('comfort') && canShare('rickshaw'));
ok('capacity: unknown category counts as 1 seat', seatsFor('limo') === 1 && !canShare('limo'));

// ---------------- distance ----------------
const P = [74.3436, 31.5204]; // Gulberg III
const eastKm = (km) => [P[0] + km / (111.32 * Math.cos((P[1] * Math.PI) / 180)), P[1]]; // a point km due east
ok('distance: straight line is the real distance (no 1.3 factor)', Math.abs(straightKm(P, eastKm(1)) - 1) < 0.01);
ok('distance: pricing distance is still straight x 1.3', distanceKm(P, eastKm(10)) === Math.round(straightKm(P, eastKm(10)) * 13) / 10);
ok('radius: 2.9 km is inside, 3.1 km is outside, 3.0 km counts as inside', withinRadius(eastKm(2.9), P) && !withinRadius(eastKm(3.1), P) && withinRadius(eastKm(2.999), P));
ok('radius: default is 3 km', SHARE_RADIUS_KM === 3);

// ---------------- who can join ----------------
const D = [74.4072, 31.4721]; // DHA Phase 5
const dEast = (km) => [D[0] + km / (111.32 * Math.cos((D[1] * Math.PI) / 180)), D[1]];
const trip = { shareable: true, status: 'active', vehicleType: 'car', anchorPickup: P, anchorDropoff: D };
const req = { vehicleType: 'car', shareable: true, pickup: eastKm(0.5), dropoff: dEast(0.6) };
const join = (over = {}) => checkJoin({ trip: { ...trip, ...(over.trip || {}) }, seatsTaken: over.seatsTaken ?? 1, request: { ...req, ...(over.request || {}) }, driverLocation: 'driverLocation' in over ? over.driverLocation : eastKm(0.4) });
const reason = (over) => { const r = join(over); return r.ok ? 'ok' : r.reason; };
ok('join: nearby rider on a matching trip is allowed', reason({}) === 'ok');
ok('join: no trip / finished trip -> trip_closed', checkJoin({ trip: null, seatsTaken: 0, request: req, driverLocation: P }).reason === 'trip_closed' && reason({ trip: { status: 'completed' } }) === 'trip_closed' && reason({ trip: { status: 'cancelled' } }) === 'trip_closed');
ok('join: first passenger opted out -> not_shareable', reason({ trip: { shareable: false } }) === 'not_shareable');
ok('join: passenger who did not opt in to sharing -> rider_not_sharing', reason({ request: { shareable: false } }) === 'rider_not_sharing' && reason({ request: { shareable: undefined } }) === 'rider_not_sharing');
ok('join: different vehicle category -> wrong_category', reason({ request: { vehicleType: 'comfort' } }) === 'wrong_category');
ok('join: all seats taken -> full', reason({ seatsTaken: 4 }) === 'full' && reason({ seatsTaken: 3 }) === 'ok');
ok('join: rickshaw has 3 seats', reason({ trip: { vehicleType: 'rickshaw' }, request: { vehicleType: 'rickshaw' }, seatsTaken: 3 }) === 'full' && reason({ trip: { vehicleType: 'rickshaw' }, request: { vehicleType: 'rickshaw' }, seatsTaken: 2 }) === 'ok');
ok('join: a bike trip is never joinable', reason({ trip: { vehicleType: 'bike', shareable: false }, request: { vehicleType: 'bike' }, seatsTaken: 1 }) === 'not_shareable');
ok('join: pickup more than 3 km from the first pickup -> pickup_too_far', reason({ request: { pickup: eastKm(3.2) } }) === 'pickup_too_far');
ok('join: drop-off more than 3 km from the first drop-off -> dropoff_too_far', reason({ request: { dropoff: dEast(3.2) } }) === 'dropoff_too_far');
ok('join: both ends are checked against the FIRST passenger, not the latest', reason({ request: { pickup: eastKm(2.95) }, driverLocation: eastKm(2.95) }) === 'ok' && reason({ request: { pickup: eastKm(3.05) }, driverLocation: eastKm(3.05) }) === 'pickup_too_far');
ok('join: rider unknown location -> captain_location_unknown', reason({ driverLocation: null }) === 'captain_location_unknown');
ok('join: rider already more than 1 km from the new pickup -> captain_too_far', reason({ driverLocation: eastKm(2.5) }) === 'captain_too_far');
ok('join: checks run in a sensible order (closed beats everything)', reason({ trip: { status: 'completed', shareable: false }, seatsTaken: 9 }) === 'trip_closed');

// ---------------- models accept the new fields ----------------
const oid = () => new mongoose.Types.ObjectId();
const place = (a, c) => ({ address: a, location: { type: 'Point', coordinates: c } });
const t = new Trip({ driver: oid(), vehicleType: 'car', baseFare: 550, capacity: 4, shareable: true, anchorPickup: place('A', P), anchorDropoff: place('B', D) });
ok('Trip model: valid, defaults to active with 0 started riders', !t.validateSync() && t.status === 'active' && t.startedCount === 0);
ok('Trip model: rejects an unknown category / negative fare / zero seats', !!new Trip({ ...t.toObject(), vehicleType: 'limo' }).validateSync() && !!new Trip({ ...t.toObject(), baseFare: -5 }).validateSync() && !!new Trip({ ...t.toObject(), capacity: 0 }).validateSync());
ok('Trip model: needs a driver and both anchors', !!new Trip({ vehicleType: 'car', baseFare: 1, capacity: 1 }).validateSync());
const r = new Ride({ passenger: oid(), pickup: place('A', P), dropoff: place('B', D), vehicleType: 'car', distanceKm: 8, suggestedFare: 420, offeredFare: 420, shareable: true, trip: t._id, shareIndex: 1, shareCount: 2, finalFare: 210 });
ok('Ride model: accepts shareable / trip / shareIndex / shareCount', !r.validateSync() && r.trip && r.shareIndex === 1 && r.shareCount === 2);
ok('Ride model: rides are not shareable unless set', new Ride({ passenger: oid(), pickup: place('A', P), dropoff: place('B', D), vehicleType: 'car', distanceKm: 8, suggestedFare: 420, offeredFare: 420 }).shareable === false);

// ---------------- demo data still valid ----------------
const d = buildData('$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ012345'); // a hash-length stand-in
let bad = 0;
for (const u of d.users) if (new User(u).validateSync()) bad++;
for (const x of d.rides) if (new Ride(x).validateSync()) bad++;
for (const x of d.ratings) if (new Rating(x).validateSync()) bad++;
for (const x of d.trips) if (new Trip(x).validateSync()) bad++;
ok('seed data: every document (incl. shared trips) validates against the models', bad === 0);

// shared trips in the demo data follow the real rules
const sharedRides = d.rides.filter((x) => x.trip);
let rulesOk = d.trips.length >= 6;
for (const tr of d.trips) {
  const rs = sharedRides.filter((x) => String(x.trip) === String(tr._id)).sort((a, b) => a.shareIndex - b.shareIndex);
  const total = rs.reduce((sum, x) => sum + x.finalFare, 0);
  if (rs.length < 2 || rs.length > tr.capacity) rulesOk = false;                       // 2..capacity passengers
  if (total !== tr.baseFare) rulesOk = false;                                          // shares add up to the base fare
  if (Math.max(...rs.map((x) => x.finalFare)) - Math.min(...rs.map((x) => x.finalFare)) > 1) rulesOk = false; // equal split
  if (!rs.every((x) => x.shareCount === rs.length && String(x.driver) === String(tr.driver))) rulesOk = false;
  for (const x of rs) {
    if (!withinRadius(x.pickup.location.coordinates, tr.anchorPickup.location.coordinates)) rulesOk = false;
    if (!withinRadius(x.dropoff.location.coordinates, tr.anchorDropoff.location.coordinates)) rulesOk = false;
  }
}
ok('seed data: shared trips split the base fare equally, stay within 3 km and respect seats', rulesOk, `(${d.trips.length} trips, ${sharedRides.length} riders)`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
