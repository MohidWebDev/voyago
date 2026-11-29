import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER } from '../geo';

const pin = (color) =>
  L.divIcon({
    className: '',
    iconSize: [28, 38],
    iconAnchor: [14, 36],
    tooltipAnchor: [0, -30],
    html: `<svg width="28" height="38" viewBox="0 0 28 38"><path d="M14 0C6.3 0 0 6.2 0 13.8 0 24 14 38 14 38s14-14 14-24.2C28 6.2 21.7 0 14 0z" fill="${color}"/><circle cx="14" cy="13.5" r="5.5" fill="#fff"/></svg>`,
  });
const pickupIcon = pin('#0F7A52');
const dropoffIcon = pin('#D01A4D');

const driverIcon = L.divIcon({
  html: '<div style="font-size:28px;line-height:28px">🚗</div>',
  className: '', iconSize: [28, 28], iconAnchor: [14, 14],
});
// Small pink dot for captains around the passenger
const captainIcon = L.divIcon({
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#D01A4D;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>',
});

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
    if (pts.length > 1) map.fitBounds(pts, { padding: [60, 60] });
    else if (pts.length === 1) map.setView(pts[0], 15);
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, fitKey, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapPicker({
  pickup, dropoff, driver, captains = [], fitKey, onPick, onMap,
  pickupLabel, dropoffLabel, zoomControl = true, height = 320, className = '',
}) {
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={12} zoomControl={zoomControl} ref={onMap}
      style={{ height }} className={`z-0 rounded-xl ${className}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />
      <ClickHandler onPick={onPick} />
      <FitBounds pickup={pickup} dropoff={dropoff} driver={driver} fitKey={fitKey} />
      {captains.map((c, i) => (
        <Marker key={i} position={[c.lat, c.lng]} icon={captainIcon}>
          {c.label && <Tooltip permanent direction="right" offset={[10, 0]}>{c.label}</Tooltip>}
        </Marker>
      ))}
      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
          {pickupLabel && <Tooltip permanent direction="top">{pickupLabel}</Tooltip>}
        </Marker>
      )}
      {dropoff && (
        <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon}>
          {dropoffLabel && <Tooltip permanent direction="top">{dropoffLabel}</Tooltip>}
        </Marker>
      )}
      {driver && <Marker position={[driver.lat, driver.lng]} icon={driverIcon} />}
      {pickup && dropoff && (
        <Polyline positions={[[pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]]} color="#D01A4D" dashArray="8" weight={4} />
      )}
    </MapContainer>
  );
}
