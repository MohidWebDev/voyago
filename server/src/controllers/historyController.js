import Ride from '../models/Ride.js';
import Rating from '../models/Rating.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';

// Past (completed/cancelled) rides for the logged-in user, either role, with totals
export const getHistory = async (req, res) => {
  const me = req.user;
  const isDriver = me.role === 'driver';
  const field = isDriver ? 'driver' : 'passenger';
  const otherField = isDriver ? 'passenger' : 'driver';

  const rides = await Ride.find({ [field]: me._id, status: { $in: ['completed', 'cancelled'] } })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('driver', 'name rating ratingCount vehicle')
    .populate('passenger', 'name rating ratingCount');

  const [given, counts, [totals], [avg], received] = await Promise.all([
    Rating.find({ from: me._id, ride: { $in: rides.map((r) => r._id) } }),
    // How many rides the other person has completed in total
    Ride.aggregate([
      { $match: { [otherField]: { $in: rides.map((r) => r[otherField]?._id).filter(Boolean) }, status: 'completed' } },
      { $group: { _id: `$${otherField}`, n: { $sum: 1 } } },
    ]),
    Ride.aggregate([
      { $match: { [field]: me._id, status: 'completed' } },
      { $group: { _id: null, trips: { $sum: 1 }, km: { $sum: '$distanceKm' }, amount: { $sum: { $add: ['$finalFare', { $ifNull: ['$tip', 0] }] } } } },
    ]),
    Rating.aggregate([{ $match: { from: me._id } }, { $group: { _id: null, avg: { $avg: '$stars' } } }]),
    // What the other person thought of me on each ride
    Rating.find({ to: me._id, ride: { $in: rides.map((r) => r._id) } }),
  ]);
  const trips = await Trip.find({ _id: { $in: rides.map((r) => r.trip).filter(Boolean) } }).select('baseFare');
  const baseBy = Object.fromEntries(trips.map((t) => [String(t._id), t.baseFare]));
  const receivedBy = Object.fromEntries(received.map((g) => [String(g.ride), g]));
  const byRide = Object.fromEntries(given.map((g) => [String(g.ride), g]));
  const tripsBy = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));

  res.json({
    rides: rides.map((r) => ({
      ...r.toObject(),
      myRating: byRide[String(r._id)] || null,
      ratingReceived: receivedBy[String(r._id)] || null,
      otherTrips: tripsBy[String(r[otherField]?._id)] || 0,
      tripFare: r.trip ? baseBy[String(r.trip)] : undefined,
    })),
    summary: {
      trips: totals?.trips || 0,
      km: Math.round((totals?.km || 0) * 10) / 10,
      amount: totals?.amount || 0,
      avgGiven: avg ? Math.round(avg.avg * 100) / 100 : null,
      rating: me.rating,
      ratingCount: me.ratingCount,
    },
  });
};

// Rate the other person on a completed ride
export const rateRide = async (req, res) => {
  const stars = Number(req.body.stars);
  const comment = (req.body.comment || '').toString().slice(0, 300);
  const TAGS = ['punctual', 'respectful', 'clean', 'navigation', 'location', 'payment'];
  const tags = Array.isArray(req.body.tags) ? [...new Set(req.body.tags.filter((t) => TAGS.includes(t)))] : [];
  const tip = Math.round(Number(req.body.tip) || 0);
  if (tip < 0 || tip > 5000) return res.status(400).json({ message: 'Tip must be between Rs 0 and Rs 5,000' });
  if (!Number.isInteger(stars) || stars < 1 || stars > 5)
    return res.status(400).json({ message: 'Rating must be 1 to 5 stars' });

  const ride = await Ride.findById(req.params.id);
  if (!ride || ride.status !== 'completed')
    return res.status(400).json({ message: 'You can only rate completed rides' });

  const me = String(req.user._id);
  let to;
  if (String(ride.passenger) === me) to = ride.driver;
  else if (String(ride.driver) === me) to = ride.passenger;
  else return res.status(403).json({ message: 'Not your ride' });

  try {
    await Rating.create({ ride: ride._id, from: req.user._id, to, stars, comment, tags });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: 'You already rated this ride' });
    throw e;
  }

  // A passenger's tip is recorded once, on the ride (paid in cash with the fare)
  if (tip > 0 && String(ride.passenger) === me)
    await Ride.updateOne({ _id: ride._id, tip: { $exists: false } }, { tip });

  // Running average, updated atomically with an aggregation-pipeline update
  await User.updateOne({ _id: to }, [
    {
      $set: {
        rating: {
          $round: [
            {
              $divide: [
                { $add: [{ $multiply: ['$rating', '$ratingCount'] }, stars] },
                { $add: ['$ratingCount', 1] },
              ],
            },
            2,
          ],
        },
        ratingCount: { $add: ['$ratingCount', 1] },
      },
    },
  ]);
  res.status(201).json({ ok: true });
};

// Driver earnings summary (cash fares of completed rides)
export const getEarnings = async (req, res) => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfDay.getDate() - 6); // last 7 days incl. today

  const rides = await Ride.find({ driver: req.user._id, status: 'completed' })
    .select('finalFare tip completedAt');
  const sum = (list) => list.reduce((t, r) => t + (r.finalFare || 0) + (r.tip || 0), 0);
  const inRange = (from) => rides.filter((r) => r.completedAt && r.completedAt >= from);

  res.json({
    today: { rides: inRange(startOfDay).length, amount: sum(inRange(startOfDay)) },
    week: { rides: inRange(startOfWeek).length, amount: sum(inRange(startOfWeek)) },
    total: { rides: rides.length, amount: sum(rides) },
  });
};

