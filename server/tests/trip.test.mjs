import Ride from '../src/models/Ride.js';
import Trip from '../src/models/Trip.js';
import Rating from '../src/models/Rating.js';
import { getTrip, finishTrip } from '../src/controllers/driverController.js';

let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log((cond ? 'PASS' : 'FAIL'), name, extra); };
const mkRes = () => ({ code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } });
const chain = (result) => { const q = { select: () => q, sort: () => q, limit: () => q, populate: () => q, then: (a, b) => Promise.resolve(result).then(a, b) }; return q; };

const ride = (id, status, over = {}) => ({
  _id: id, status, passenger: { _id: 'p' + id, name: 'Pax ' + id }, trip: 't1', finalFare: 275,
  toObject() { return { _id: id, status, passenger: this.passenger, trip: 't1', finalFare: this.finalFare, shareToken: 'secret', pinAttempts: 2, ...over }; }, ...over,
});

// harness: `latest` is the ride the DB query would find, `tripRides` the non-cancelled rides of the trip,
// `everyone` the count including cancelled, `legacy` an old ride with no trip
let latest, tripRides, everyone, legacy, ratings;
const wire = () => {
  Ride.findOne = (q) => chain(q.trip ? latest : legacy);
  Trip.findById = async () => ({ toObject: () => ({ _id: 't1', baseFare: 550, capacity: 4, seatsTaken: 2, shareable: true }) });
  Ride.find = () => chain(tripRides);
  Ride.countDocuments = async () => everyone;
  Ride.aggregate = async () => [{ _id: 'pr1', n: 7 }];
  Rating.find = () => chain(ratings);
};
const get = async () => { const r = mkRes(); await getTrip({ user: { _id: 'd1' } }, r); return r; };
const reset = () => { latest = { trip: 't1' }; tripRides = []; everyone = 1; legacy = null; ratings = []; wire(); };

// nothing going on
reset(); latest = null; let r = await get();
ok('trip: no rides -> empty', r.body.trip === null && r.body.rides.length === 0);

// legacy ride with no trip
reset(); latest = null; legacy = ride('l1', 'in_progress', { trip: undefined }); r = await get();
ok('trip: an older ride with no trip is still returned (trip is null)', r.body.trip === null && r.body.rides.length === 1);

// two riders on the trip
reset(); everyone = 2; tripRides = [ride('r1', 'in_progress'), ride('r2', 'arrived')]; ratings = [{ ride: 'r1' }]; r = await get();
ok('trip: returns the trip and both riders, in order', r.body.trip._id === 't1' && r.body.trip.baseFare === 550 && r.body.rides.map((x) => x._id).join() === 'r1,r2');
ok('trip: private fields are not sent (tracking link, PIN attempts)', r.body.rides.every((x) => !('shareToken' in x) && !('pinAttempts' in x)));
ok('trip: shows how many rides each passenger has done and whether she has been rated', r.body.rides[0].passengerRides === 7 && r.body.rides[0].rated === true && r.body.rides[1].rated === false);

// everyone dropped off, cash not yet confirmed -> still returned so she can confirm and rate
reset(); everyone = 2; tripRides = [ride('r1', 'completed'), ride('r2', 'completed')]; r = await get();
ok('trip: all dropped off but cash unconfirmed -> still shown', r.body.trip && r.body.rides.length === 2);

// all settled (DB would not return a `latest`) -> nothing
reset(); latest = null; r = await get();
ok('trip: all dropped off and cash confirmed -> nothing to show', r.body.trip === null);

// a solo trip that has finished: the ride-completed page handles it
reset(); everyone = 1; tripRides = [ride('r1', 'completed')]; r = await get();
ok('trip: a finished solo trip is not returned (completed page handles it)', r.body.trip === null && r.body.rides.length === 0);

// second rider cancelled, first one completed but cash unconfirmed -> returned
reset(); everyone = 2; tripRides = [ride('r1', 'completed')]; r = await get();
ok('trip: co-rider cancelled, first rider dropped off, cash unconfirmed -> still returned', r.body.trip && r.body.rides.length === 1);

// a solo trip still in progress
reset(); everyone = 1; tripRides = [ride('r1', 'in_progress')]; r = await get();
ok('trip: a solo trip in progress is returned with one rider', r.body.trip && r.body.rides.length === 1);

// ---- finishing a trip ----
let call = null;
Ride.updateMany = async (q, u) => { call = [q, u]; return { modifiedCount: 2 }; };
r = mkRes(); await finishTrip({ params: { id: 't1' }, user: { _id: 'd1' } }, r);
ok('finish: only this captain\'s dropped-off rides with unconfirmed cash are marked collected', call[0].trip === 't1' && call[0].driver === 'd1' && call[0].status === 'completed' && call[0].collectedAt.$exists === false && call[1].$set.collectedAt instanceof Date && r.body.updated === 2);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
