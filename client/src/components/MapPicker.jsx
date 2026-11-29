import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { DEFAULT_CENTER } from '../geo';

const base = { iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow,
  iconSize: [25, 41], iconAnchor: [12, 41], shadowSize: [41, 41] };
const pickupIcon = new L.Icon(base);
// Tint the dropoff marker red using a CSS hue rotation class
const driverIcon = L.divIcon({
  html: '<div style="font-size:28px;line-height:28px">🚗</div>',
  className: '', iconSize: [28, 28], iconAnchor: [14, 14],
});
const dropoffIcon = new L.Icon({ ...base, className: 'dropoff-marker' });

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick?.(e.latlng.lat, e.latlng.lng) });
  return null;
}

// Re-fits the view when the points (or `fitKey`) change, not on every driver move
function FitBounds({ pickup, dropoff, driver, fitKey }) {
  const map = useMap();
  const driverRef = useRef(driver);
  driverRef.current = driver;
  useEffect(() => {
    const pts = [pickup, dropoff, driverRef.current].filter(Boolean).map((p) => [p.lat, p.lng]);
    if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] });
    else if (pts.length === 1) map.setView(pts[0], 15);
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, fitKey, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapPicker({ pickup, dropoff, driver, fitKey, onPick, height = 320 }) {
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={12} style={{ height }} className="z-0 rounded-xl">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      <FitBounds pickup={pickup} dropoff={dropoff} driver={driver} fitKey={fitKey} />
      {pickup && <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon} />}
      {dropoff && <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon} />}
      {driver && <Marker position={[driver.lat, driver.lng]} icon={driverIcon} />}
      {pickup && dropoff && (
        <Polyline positions={[[pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]]} color="#16a34a" dashArray="6" />
      )}
    </MapContainer>
  );
}
