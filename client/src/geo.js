// Free OpenStreetMap Nominatim helpers (restricted to Pakistan)
const BASE = 'https://nominatim.openstreetmap.org';

export async function searchPlaces(q) {
  const url = `${BASE}/search?format=json&limit=5&countrycodes=pk&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) return [];
  const data = await res.json();
  return data.map((d) => ({ address: d.display_name, lat: +d.lat, lng: +d.lon }));
}

export async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(`${BASE}/reverse?format=json&lat=${lat}&lon=${lng}`);
    const data = await res.json();
    if (data.display_name) return data.display_name;
  } catch { /* fall through */ }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export const DEFAULT_CENTER = [31.5204, 74.3587]; // Lahore

// Road-distance estimate (straight line x 1.3), same formula as the server
export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) * 1.3;
}
export const etaMinutes = (km) => Math.max(1, Math.round((km / 25) * 60));
export const formatDistance = (km) => (km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)} km`);
