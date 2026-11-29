import Ride from '../models/Ride.js';
import User from '../models/User.js';

// Public numbers for the welcome page
export const getStats = async (_req, res) => {
  const [ridesCompleted, [agg]] = await Promise.all([
    Ride.countDocuments({ status: 'completed' }),
    User.aggregate([
      { $match: { role: 'driver', ratingCount: { $gt: 0 } } },
      { $group: { _id: null, points: { $sum: { $multiply: ['$rating', '$ratingCount'] } }, count: { $sum: '$ratingCount' } } },
    ]),
  ]);
  res.json({
    ridesCompleted,
    // Average rating across all driver ratings, or null if nobody has been rated yet
    captainRating: agg ? Math.round((agg.points / agg.count) * 100) / 100 : null,
  });
};
