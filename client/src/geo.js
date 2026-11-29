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
