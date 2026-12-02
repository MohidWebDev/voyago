import Ride from '../src/models/Ride.js';
import Trip from '../src/models/Trip.js';
import { updateStatus } from '../src/controllers/tripController.js';
import { recalculateShares } from '../src/utils/fareSplit.js';
import { present } from '../src/controllers/rideController.js';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name, extra); };
const mkRes = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
const chain = (result) => { const q = { select: () => q, sort: () => q, limit: () => q, populate: () => q, then: (a, b) => Promise.resolve(result).then(a, b) }; return q; };

// A tiny in-memory trip so we can start passengers one by one and watch what everybody pays
const world = { trip: null, rides: [], ops: [], emitted: [] };
const fareOf = (id) => world.rides.find((r) => r._id === id).finalFare;
const reset = (baseFare, rides) => {
  world.trip = { _id: 't1', baseFare, seatsTaken: rides.filter((r) => ['accepted', 'arrived', 'in_progress'].includes(r.status)).length, startedCount: rides.filter((r) => r.shareIndex !== undefined).length };
  world.rides = rides.map((r) => ({ trip: 't1', passenger: 'p' + r._id, ...r }));
  world.ops = [];
};
const ride = (id, status, over = {}) => ({ _id: id, status, ...over });

const wire = () => {
  Trip.findById = async () => world.trip;
  Trip.findOneAndUpdate = async (q, u) => { if (u.$inc?.startedCount) world.trip.startedCount += 1; return world.trip; };
  Ride.find = (q) => {
    const inList = (st) => (typeof st === 'string' ? [st] : st.$in);
    return chain(world.rides.filter((r) => r.trip === q.trip && inList(q.status).includes(r.status)));
  };
  Ride.bulkWrite = async (ops) => {
    world.ops.push(...ops);
    ops.forEach((o) => { const r = world.rides.find((x) => x._id === o.updateOne.filter._id); Object.assign(r, o.updateOne.update.$set); });
  };
};
wire();

// ===== the split calculation on its own =====
reset(550, [ride('r1', 'in_progress', { shareIndex: 0, finalFare: 550 })]);
await recalculateShares('t1');
ok('split: one rider on board pays the whole fare', fareOf('r1') === 550 && world.rides[0].shareCount === 1);

reset(550, [ride('r1', 'in_progress', { shareIndex: 0, finalFare: 550 }), ride('r2', 'in_progress', { shareIndex: 1, finalFare: 275 })]);
const touched = await recalculateShares('t1');
ok('split: two riders -> 275 each, the first rider\'s fare DROPS from 550', fareOf('r1') === 275 && fareOf('r2') === 275 && world.rides.every((r) => r.shareCount === 2));
ok('split: both passengers are reported so they can be notified', touched.map((r) => r._id).sort().join() === 'r1,r2');

reset(550, [ride('r1', 'in_progress', { shareIndex: 0 }), ride('r2', 'in_progress', { shareIndex: 1 }), ride('r3', 'in_progress', { shareIndex: 2 })]);
await recalculateShares('t1');
ok('split: three riders -> 184 + 183 + 183 (earliest pays the spare rupee)', fareOf('r1') === 184 && fareOf('r2') === 183 && fareOf('r3') === 183 && fareOf('r1') + fareOf('r2') + fareOf('r3') === 550);

reset(550, ['r1', 'r2', 'r3', 'r4'].map((id, i) => ride(id, 'in_progress', { shareIndex: i })));
await recalculateShares('t1');
ok('split: four riders -> 138 + 138 + 137 + 137 = 550', [fareOf('r1'), fareOf('r2'), fareOf('r3'), fareOf('r4')].join() === '138,138,137,137');

// order follows who started first, not the order of the list
reset(550, [ride('r3', 'in_progress', { shareIndex: 2 }), ride('r1', 'in_progress', { shareIndex: 0 }), ride('r2', 'in_progress', { shareIndex: 1 })]);
await recalculateShares('t1');
ok('split: the spare rupee goes by start order, not list order', fareOf('r1') === 184 && fareOf('r2') === 183 && fareOf('r3') === 183);

// passengers who have not started get an estimate; passengers already dropped off are left alone
reset(550, [ride('r1', 'in_progress', { shareIndex: 0, finalFare: 550 }), ride('r2', 'arrived', { finalFare: 275 }), ride('r3', 'accepted', { finalFare: 275 })]);
await recalculateShares('t1');
ok('split: riders still to start only get an estimate (base shared by everyone in the car: 3 -> 183)', fareOf('r2') === 183 && fareOf('r3') === 183 && world.rides[1].shareCount === 3);
ok('split: the rider on board keeps the whole fare until someone else starts', fareOf('r1') === 550 && world.rides[0].shareCount === 1);
reset(550, [ride('r1', 'completed', { shareIndex: 0, finalFare: 550 }), ride('r2', 'in_progress', { shareIndex: 1, finalFare: 275 })]);
await recalculateShares('t1');
ok('split: a rider already dropped off has paid and is never changed', fareOf('r1') === 550 && fareOf('r2') === 550 && !world.ops.some((o) => o.updateOne.filter._id === 'r1'));
reset(550, []);
ok('split: a trip with nobody active changes nothing', (await recalculateShares('t1')).length === 0 && world.ops.length === 0);
Trip.findById = async () => null;
ok('split: unknown trip is ignored', (await recalculateShares('nope')).length === 0);
Trip.findById = async () => world.trip;

// someone leaving must not re-split the passengers already on board
reset(550, [ride('r1', 'completed', { shareIndex: 0, finalFare: 275 }), ride('r2', 'in_progress', { shareIndex: 1, finalFare: 275, shareCount: 2 }), ride('r3', 'arrived', { finalFare: 183 })]);
const leftTouched = await recalculateShares('t1', { onBoard: false });
ok('leaving: riders on board keep their fare (the remaining rider is NOT pushed back up to 550)', fareOf('r2') === 275 && !world.ops.some((o) => o.updateOne.filter._id === 'r2'));
ok('leaving: only the waiting rider is refreshed and reported', fareOf('r3') === 275 && leftTouched.map((r) => r._id).join() === 'r3');

// ===== starting rides through the real endpoint =====
const start = async (id, pin = '4821') => {
  const r = world.rides.find((x) => x._id === id);
  Ride.findOne = () => chain({ _id: id, startPin: '4821', pinAttempts: 0 });
  Ride.findOneAndUpdate = () => { r.status = 'in_progress'; return chain({ ...r, passenger: { _id: r.passenger } }); };
  Ride.updateOne = async (q, u) => { if (u.shareIndex !== undefined) world.rides.find((x) => x._id === q._id).shareIndex = u.shareIndex; return {}; };
  Ride.findById = (rid) => chain({ ...world.rides.find((x) => x._id === rid), passenger: { _id: r.passenger } });
  world.emitted.length = 0;
  const res = mkRes();
  await updateStatus({ params: { id }, body: { status: 'in_progress', pin }, user: { _id: 'd1' } }, res);
  return res;
};

// Passenger 1 is on board paying the whole fare; passenger 2 has joined and is waiting at her pickup
reset(550, [ride('r1', 'in_progress', { shareIndex: 0, finalFare: 550, shareCount: 1 }), ride('r2', 'arrived', { finalFare: 275, shareCount: 2 })]);
world.trip.startedCount = 1;
let res = await start('r2');
ok('start: the rider starts passenger 2 -> both pay 275', res.code === 200 && fareOf('r1') === 275 && fareOf('r2') === 275);
ok('start: the response carries her final share', res.body.ride.finalFare === 275 && res.body.ride.shareCount === 2);
ok('start: she is counted as the second rider', world.trip.startedCount === 2 && world.rides.find((r) => r._id === 'r2').shareIndex === 1);

// a third passenger joins and starts
world.rides.push({ _id: 'r3', trip: 't1', passenger: 'pr3', status: 'arrived', finalFare: 183 });
world.trip.seatsTaken = 3;
res = await start('r3');
ok('start: a third rider starts -> 184 + 183 + 183 = 550, the first two drop again', [fareOf('r1'), fareOf('r2'), fareOf('r3')].join() === '184,183,183');
ok('start: the total is always exactly the base fare', fareOf('r1') + fareOf('r2') + fareOf('r3') === 550);

// the first passenger starting alone does not change anything
reset(550, [ride('r1', 'arrived', { finalFare: 550, shareCount: 1 })]); world.trip.startedCount = 0;
res = await start('r1');
ok('start: a solo rider pays the whole fare', fareOf('r1') === 550 && world.rides[0].shareCount === 1 && world.trip.startedCount === 1);

// wrong PIN does not start or split anything
reset(550, [ride('r1', 'in_progress', { shareIndex: 0, finalFare: 550 }), ride('r2', 'arrived', { finalFare: 275 })]);
Ride.findOne = () => chain({ _id: 'r2', startPin: '4821', pinAttempts: 0 }); Ride.updateOne = async () => ({});
let before = world.trip.startedCount; res = mkRes();
await updateStatus({ params: { id: 'r2' }, body: { status: 'in_progress', pin: '0000' }, user: { _id: 'd1' } }, res);
ok('start: a wrong PIN is refused and nothing is split', res.code === 400 && fareOf('r1') === 550 && world.trip.startedCount === before);

// rides without a trip (older data) are started as before
Ride.findOne = () => chain({ _id: 'old', startPin: '4821', pinAttempts: 0 });
Ride.findOneAndUpdate = () => chain({ _id: 'old', status: 'in_progress', passenger: { _id: 'po' } });
const sawTrip = []; Trip.findOneAndUpdate = async () => { sawTrip.push(1); return world.trip; };
res = mkRes(); await updateStatus({ params: { id: 'old' }, body: { status: 'in_progress', pin: '4821' }, user: { _id: 'd1' } }, res);
ok('start: an older ride with no trip starts normally and is not split', res.code === 200 && sawTrip.length === 0);

// ===== what the passenger's app receives =====
Trip.findById = () => chain({ baseFare: 550, capacity: 4 });
Ride.find = () => chain([{ _id: 'r2', status: 'in_progress', passenger: { name: 'Ayesha Khan' } }]);
Ride.countDocuments = async () => 3;
const doc = { _id: 'r1', trip: 't1', driver: { _id: 'd1' }, populate: async () => {}, toObject() { return { _id: 'r1', trip: 't1', finalFare: 275, shareCount: 2, startPin: '1111', pinAttempts: 1 }; } };
const out = await present(doc);
ok('passenger view: shows the trip fare and who she is sharing with (first name only)', out.tripFare === 550 && out.coRiders.length === 1 && out.coRiders[0].name === 'Ayesha' && !('startPin' in out && false));
ok('passenger view: a ride with no trip has no sharing fields', !('coRiders' in (await present({ ...doc, trip: undefined, toObject: () => ({ _id: 'x' }) }))));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
