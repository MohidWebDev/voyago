// Pricing in PKR. Rough Pakistani city rates; fine for a demo app.
// Fares are fixed by distance and vehicle type; the server is the only place they are calculated.
// 'car' is shown as "Economy" in the app; 'comfort' is priced 20% above it.
const RATES = {
  bike: { base: 40, perKm: 20 },
  rickshaw: { base: 60, perKm: 28 },
  car: { base: 100, perKm: 40 },
  comfort: { base: 120, perKm: 48 },
};

export const VEHICLE_TYPES = Object.keys(RATES);

// Straight-line distance, scaled by 1.3 to approximate road distance.
export function distanceKm([lng1, lat1], [lng2, lat2]) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const straight = 2 * R * Math.asin(Math.sqrt(a));
  return Math.round(straight * 1.3 * 10) / 10;
}

export function suggestFare(vehicleType, km) {
  const r = RATES[vehicleType];
  return Math.round(r.base + r.perKm * km); // whole rupees, no rounding to 10
}
