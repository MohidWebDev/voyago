import Ride from '../models/Ride.js';

// A ride request stays open for 5 minutes; raising the offer restarts the clock
export const RIDE_WINDOW_MS = 5 * 60 * 1000;
export const newExpiry = () => new Date(Date.now() + RIDE_WINDOW_MS);

// Cancel requests nobody accepted in time (checked lazily whenever they are read)
export async function expireStale(extra = {}) {
  const now = new Date();
  await Ride.updateMany(
    {
      ...extra,
      status: 'requested',
      $or: [
        { expiresAt: { $lt: now } },
        { expiresAt: { $exists: false }, createdAt: { $lt: new Date(now - RIDE_WINDOW_MS) } },
      ],
    },
    { status: 'cancelled', cancelledBy: 'system' }
  );
}
