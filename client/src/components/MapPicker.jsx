import { useEffect } from 'react';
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
const dropoffIcon = new L.Icon({ ...base, className: 'dropoff-marker' });

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick?.(e.latlng.lat, e.latlng.lng) });
  return null;
}

function FitBounds({ pickup, dropoff }) {
  const map = useMap();
  useEffect(() => {
    if (pickup && dropoff) map.fitBounds([[pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]], { padding: [40, 40] });
    else if (pickup) map.setView([pickup.lat, pickup.lng], 15);
    else if (dropoff) map.setView([dropoff.lat, dropoff.lng], 15);
  }, [pickup, dropoff, map]);
  return null;
}

export default function MapPicker({ pickup, dropoff, onPick, height = 320 }) {
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={12} style={{ height }} className="z-0 rounded-xl">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      <FitBounds pickup={pickup} dropoff={dropoff} />
      {pickup && <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon} />}
      {dropoff && <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon} />}
      {pickup && dropoff && (
        <Polyline positions={[[pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]]} color="#16a34a" dashArray="6" />
      )}
    </MapContainer>
  );
}
