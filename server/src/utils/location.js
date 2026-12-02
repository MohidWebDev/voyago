// A rider's position is only trusted for matching passengers while it is recent: if her app stopped
// sending updates (phone locked, no signal) she may be far from where the database says she is.
export const MAX_LOCATION_AGE_MS = 2 * 60 * 1000;

// Her [lng, lat] if the position is fresh, otherwise null
export function freshLocation(user, now = Date.now()) {
  const c = user?.location?.coordinates;
  if (!c || !user.locationAt) return null;
  return now - new Date(user.locationAt).getTime() <= MAX_LOCATION_AGE_MS ? c : null;
}
