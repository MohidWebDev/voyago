import Ride from '../src/models/Ride.js';
import Trip from '../src/models/Trip.js';
import { acceptRide } from '../src/controllers/acceptController.js';
import { getRequests } from '../src/controllers/driverController.js';
import { rideLeftTrip } from '../src/utils/tripState.js';
import { previewShare, JOIN_MESSAGES } from '../src/utils/sharing.js';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name, extra); };
const mkRes = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
// a thenable query: every chained call returns itself, awaiting gives `result`
const chain = (result) => { const q = { select: () => q, sort: () => q, limit: () => q, populate: () => q, then: (a, b) => Promise.resolve(result).then(a, b) }; return q; };

// geometry: a point km due east of Gulberg III
const P = [74.3436, 31.5204], D = [74.4072, 31.4721];
const east = (o, km) => [o[0] + km / (111.32 * Math.cos((o[1] * Math.PI) / 180)), o[1]];
const place = (c) => ({ address: 'x', location: { type: 'Point', coordinates: c } });

const makeTrip = (over = {}) => ({ _id: 't1', driver: 'd1', status: 'active', shareable: true, vehicleType: 'car', capacity: 4, seatsTaken: 1, baseFare: 550, anchorPickup: place(P), anchorDropoff: place(D), ...over });
const driver = (over = {}) => ({ _id: 'd1', isOnline: true, vehicle: { type: 'car' }, location: { coordinates: east(P, 0.3) }, locationAt: new Date(), ...over });
const candidateDoc = (over = {}) => ({ offeredFare: 480, shareable: true, vehicleType: 'car', pickup: place(east(P, 0.5)), dropoff: place(east(D, 0.4)), ...over });

// ---- stub harness for the join path ----
const log = [];
let busyRide, tripDoc, candidate, reservedDoc, claimDoc, others;
const wire = () => {
  log.length = 0;
  Ride.findOne = (q) => (q.driver ? Promise.resolve(busyRide) : chain(candidate));
  Trip.findOne = async () => tripDoc;
  Trip.findOneAndUpdate = async (q, u) => { log.push(['reserve', q, u]); return reservedDoc; };
  Ride.findOneAndUpdate = (q, u) => { log.push(['claim', q, u]); return chain(claimDoc ? { ...claimDoc, _id: 'r2', passenger: 'p2', ...u, populate: async () => {}, toObject() { return { _id: 'r2', finalFare: u.finalFare }; } } : null); };
  Trip.updateOne = async (q, u) => { log.push(['trip.updateOne', q, u]); return {}; };
  Ride.find = () => chain(others);
  Ride.countDocuments = async () => 0; // trip count shown on the captain's card
  Trip.findById = () => chain({ baseFare: 550, capacity: 4 }); // used when the ride is sent back to the client
};
const join = async (u = driver()) => { const res = mkRes(); await acceptRide({ params: { id: 'r2' }, user: u }, res); return res; };

// ===== joining a trip =====
busyRide = { _id: 'r1' }; tripDoc = makeTrip(); candidate = candidateDoc(); reservedDoc = makeTrip({ seatsTaken: 2 }); claimDoc = {}; others = [{ _id: 'r1', passenger: 'p1' }];
wire(); let res = await join();
const claim = log.find((l) => l[0] === 'claim'), reserve = log.find((l) => l[0] === 'reserve');
ok('join: second rider joins the captain\'s trip', res.code === 200 && res.body.joined === true);
ok('join: seat reserved atomically (only while a seat is free and the trip is active + shareable)', reserve[1].seatsTaken.$lt === 4 && reserve[1].status === 'active' && reserve[1].shareable === true && reserve[2].$inc.seatsTaken === 1);
ok('join: ride claimed into the same trip, assigned to this captain', String(claim[2].trip) === 't1' && claim[2].driver === 'd1' && claim[2].status === 'accepted');
ok('join: Rs 550 between 2 riders -> her estimated share is 275, shown to both', claim[2].finalFare === 275 && claim[2].shareCount === 2 && res.body.shares.join() === '275,275' && res.body.baseFare === 550);
ok('join: gets her own PIN and tracking link', /^\d{4}$/.test(claim[2].startPin) && claim[2].shareToken.length === 24);
ok('join: only a passenger who opted in can be claimed', claim[1].shareable === true && claim[1].status === 'requested');
ok('join: first passenger\'s fare is NOT changed yet (only on start)', !log.some((l) => l[0] === 'claim' && l[1]._id === 'r1'));

reservedDoc = makeTrip({ seatsTaken: 3 }); wire(); res = await join();
ok('join: third rider -> estimate 183, shares 184+183+183', log.find((l) => l[0] === 'claim')[2].finalFare === 183 && res.body.shares.join() === '184,183,183' && res.body.riders === 3);
reservedDoc = makeTrip({ seatsTaken: 4 }); wire(); res = await join();
ok('join: fourth rider -> estimate 137, shares 138+138+137+137', log.find((l) => l[0] === 'claim')[2].finalFare === 137 && res.body.shares.join() === '138,138,137,137');
ok('preview helper agrees', previewShare(550, 2) === 275 && previewShare(550, 3) === 183 && previewShare(550, 4) === 137 && previewShare(550, 1) === 550);

// ===== refusals =====
const refuse = async (name, setup, msg, expectNoReserve = true) => {
  busyRide = { _id: 'r1' }; tripDoc = makeTrip(); candidate = candidateDoc(); reservedDoc = makeTrip({ seatsTaken: 2 }); claimDoc = {}; others = [];
  setup(); wire(); const r = await join(typeof driverOverride === 'undefined' ? driver() : driverOverride);
  ok(`refuse: ${name}`, r.code === 409 && (msg instanceof RegExp ? msg.test(r.body.message) : r.body.message === msg), `-> ${r.code} "${r.body?.message}"`);
  if (expectNoReserve) ok(`   ...and no seat was reserved / nothing claimed (${name})`, !log.some((l) => l[0] === 'reserve' || l[0] === 'claim'));
};
let driverOverride;
await refuse('captain with a legacy ride (no trip)', () => { tripDoc = null; }, /already have an active ride/i);
await refuse('request already taken / expired', () => { candidate = null; }, /no longer available/i);
await refuse('passenger did not opt in to sharing', () => { candidate = candidateDoc({ shareable: false }); }, JOIN_MESSAGES.rider_not_sharing);
await refuse('first passenger did not opt in to sharing', () => { tripDoc = makeTrip({ shareable: false }); }, JOIN_MESSAGES.not_shareable);
await refuse('pickup more than 1 km from the first pickup', () => { candidate = candidateDoc({ pickup: place(east(P, 1.6)) }); }, JOIN_MESSAGES.pickup_too_far);
await refuse('drop-off more than 1 km from the first drop-off', () => { candidate = candidateDoc({ dropoff: place(east(D, 1.6)) }); }, JOIN_MESSAGES.dropoff_too_far);
await refuse('vehicle full', () => { tripDoc = makeTrip({ seatsTaken: 4 }); }, JOIN_MESSAGES.full);
driverOverride = driver({ location: { coordinates: east(P, 3) } });
await refuse('captain already more than 1 km from the pickup', () => {}, JOIN_MESSAGES.captain_too_far);
driverOverride = driver({ location: undefined });
await refuse('captain location unknown', () => {}, JOIN_MESSAGES.captain_location_unknown);
driverOverride = undefined;

// two accepts at the same moment for the last seat: the loser's reservation returns null
busyRide = { _id: 'r1' }; tripDoc = makeTrip({ seatsTaken: 3 }); candidate = candidateDoc(); reservedDoc = null; claimDoc = {}; others = [];
wire(); res = await join();
ok('race: last seat already reserved by another accept -> 409 "full", ride not claimed', res.code === 409 && res.body.message === JOIN_MESSAGES.full && !log.some((l) => l[0] === 'claim'));
// another captain wins the passenger between the check and the claim: seat is handed back
reservedDoc = makeTrip({ seatsTaken: 2 }); claimDoc = null; wire(); res = await join();
const back = log.find((l) => l[0] === 'trip.updateOne');
ok('race: lost the ride after reserving -> 409 and the seat is released', res.code === 409 && /another captain/i.test(res.body.message) && back && back[2].$inc.seatsTaken === -1);

// ===== captain's request list =====
const mkReq = (id, over = {}) => ({ _id: id, status: 'requested', vehicleType: 'car', shareable: true, passenger: { _id: 'p' + id }, pickup: place(east(P, 0.4)), dropoff: place(east(D, 0.3)), toObject() { return { _id: id, vehicleType: this.vehicleType, shareable: this.shareable, pickup: this.pickup, dropoff: this.dropoff, offeredFare: 480 }; }, ...over });
const listFor = async (u, rides) => {
  Ride.findOne = () => Promise.resolve(busyRide);
  Trip.findOne = async () => tripDoc;
  let query = null;
  Ride.find = (q) => { query = q; return chain(rides); };
  Ride.aggregate = async () => [];
  const r = mkRes(); await getRequests({ user: u }, r); return { r, query };
};
const near = mkReq('near', { pickup: place(east(P, 0.35)) });
const mid = mkReq('mid', { pickup: place(east(P, 0.5)) });
const farPickup = mkReq('farPickup', { pickup: place(east(P, 2.4)) });
const farDrop = mkReq('farDrop', { dropoff: place(east(D, 2)) });
const wrongCat = mkReq('wrongCat', { vehicleType: 'comfort' });
const notSharing = mkReq('notSharing', { shareable: false });

busyRide = null; tripDoc = null;
let out = await listFor(driver(), [mid, near]);
ok('requests: a free captain sees every open request, unmarked', out.r.body.requests.length === 2 && out.r.body.requests.every((x) => x.sharedMatch === null) && !('shareable' in out.query));
busyRide = { _id: 'r1' }; tripDoc = makeTrip({ seatsTaken: 1 });
out = await listFor(driver({ location: { coordinates: east(P, 0.3) } }), [mid, near, farPickup, farDrop, wrongCat, notSharing]);
const ids = out.r.body.requests.map((x) => x._id);
ok('requests: a captain on a trip sees only passengers who can join, nearest pickup first', ids.join() === 'near,mid', `-> ${ids.join()}`);
ok('requests: matches carry the projected share (550 between 2 = 275)', out.r.body.requests.every((x) => x.sharedMatch && x.sharedMatch.riders === 2 && x.sharedMatch.estimatedShare === 275 && x.sharedMatch.baseFare === 550));
ok('requests: query only asks for passengers who opted in', out.query.shareable === true);
tripDoc = makeTrip({ seatsTaken: 4 });
out = await listFor(driver(), [near, mid]);
ok('requests: a full vehicle sees nobody', out.r.body.requests.length === 0);
tripDoc = makeTrip({ seatsTaken: 2 });
out = await listFor(driver(), [near]);
ok('requests: with 2 on board the projected share for a third is 183', out.r.body.requests[0].sharedMatch.riders === 3 && out.r.body.requests[0].sharedMatch.estimatedShare === 183);
tripDoc = makeTrip({ shareable: false });
out = await listFor(driver(), [near]);
ok('requests: captain on a non-shareable trip sees nothing', out.r.body.requests.length === 0);
tripDoc = null;
out = await listFor(driver(), [near]);
ok('requests: captain on a legacy ride (no trip) sees nothing', out.r.body.requests.length === 0);
busyRide = null;
out = await listFor(driver({ isOnline: false }), [near]);
ok('requests: offline captain sees nothing', out.r.body.requests.length === 0);

// ===== seats are freed and the trip closes when nobody is left =====
Trip.findById = async () => ({ baseFare: 550, seatsTaken: 1, status: 'active', anchorRide: 'other', startedCount: 0 });
Ride.find = () => chain([]);
Ride.bulkWrite = async () => ({});
const upd = []; let live = 0, done = 0;
Trip.updateOne = async (q, u) => { upd.push([q, u]); return {}; };
Ride.countDocuments = async (q) => (q.status === 'completed' ? done : live);
live = 1; await rideLeftTrip('t1');
ok('trip: a passenger leaving frees her seat; trip stays open while others ride', upd.length === 1 && upd[0][1].$inc.seatsTaken === -1 && upd[0][0].seatsTaken.$gt === 0);
upd.length = 0; live = 0; done = 2; await rideLeftTrip('t1');
ok('trip: last passenger dropped off -> trip completed', upd.length === 2 && upd[1][1].status === 'completed' && upd[1][0].status === 'active');
upd.length = 0; live = 0; done = 0; await rideLeftTrip('t1');
ok('trip: everyone cancelled -> trip cancelled', upd[1][1].status === 'cancelled');
upd.length = 0; await rideLeftTrip(undefined);
ok('trip: rides without a trip are ignored', upd.length === 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
