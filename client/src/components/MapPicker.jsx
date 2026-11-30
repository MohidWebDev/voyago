import { useEffect, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { DEFAULT_CENTER } from "../geo";

const pin = (color) =>
  L.divIcon({
    className: "",
    iconSize: [20, 28],
    iconAnchor: [10, 26],
    tooltipAnchor: [0, -24],
    html: `<svg width="20" height="28" viewBox="0 0 28 38"><path d="M14 0C6.3 0 0 6.2 0 13.8 0 24 14 38 14 38s14-14 14-24.2C28 6.2 21.7 0 14 0z" fill="${color}"/><circle cx="14" cy="13.5" r="5.5" fill="#fff"/></svg>`,
  });
const pickupIcon = pin("#0F7A52");
const dropoffIcon = pin("#D01A4D");

const driverIcon = L.divIcon({
  className: "",
  iconSize: [34, 34],
  iconAnchor: [17, 17],
  tooltipAnchor: [14, 0],
  html: '<div style="width:34px;height:34px;border-radius:50%;background:#D01A4D;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg></div>',
});
// Small pink dot for captains around the passenger
const captainIcon = L.divIcon({
  className: "",
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#D01A4D;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)"></div>',
});

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick?.(e.latlng.lat, e.latlng.lng) });
  return null;
}

// Re-fits the view when the points (or `fitKey`) change, not on every driver move
function FitBounds({ pickup, dropoff, driver, captains, fitKey }) {
  const map = useMap();
  const driverRef = useRef(driver);
  driverRef.current = driver;
  const capRef = useRef(captains);
  capRef.current = captains;
  useEffect(() => {
    // With no pickup/dropoff (captain's request map) frame the captain and the markers
    const extra = !pickup && !dropoff ? capRef.current : [];
    const pts = [pickup, dropoff, driverRef.current, ...extra]
      .filter(Boolean)
      .map((p) => [p.lat, p.lng]);
    if (pts.length > 1) map.fitBounds(pts, { padding: [60, 60] });
    else if (pts.length === 1) map.setView(pts[0], 15);
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng, fitKey, map]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function MapPicker({
  pickup,
  dropoff,
  driver,
  line,
  captains = [],
  fitKey,
  onPick,
  onMap,
  pickupLabel,
  dropoffLabel,
  zoomControl = true,
  height = 320,
  className = "",
}) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={12}
      zoomControl={zoomControl}
      attributionControl={false}
      ref={onMap}
      style={{ height }}
      className={`z-0 rounded-xl ${className}`}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      <ClickHandler onPick={onPick} />
      <FitBounds
        pickup={pickup}
        dropoff={dropoff}
        driver={driver}
        captains={captains}
        fitKey={fitKey}
      />
      {captains.map((c, i) => (
        <Marker key={i} position={[c.lat, c.lng]} icon={captainIcon}>
          {c.label && (
            <Tooltip permanent direction="right" offset={[10, 0]}>
              {c.label}
            </Tooltip>
          )}
        </Marker>
      ))}
      {pickup && (
        <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
          {pickupLabel && (
            <Tooltip permanent direction="top">
              {pickupLabel}
            </Tooltip>
          )}
        </Marker>
      )}
      {dropoff && (
        <Marker position={[dropoff.lat, dropoff.lng]} icon={dropoffIcon}>
          {dropoffLabel && (
            <Tooltip permanent direction="top">
              {dropoffLabel}
            </Tooltip>
          )}
        </Marker>
      )}
      {driver && (
        <Marker position={[driver.lat, driver.lng]} icon={driverIcon}>
          {driver.label && (
            <Tooltip permanent direction="right">
              {driver.label}
            </Tooltip>
          )}
        </Marker>
      )}
      {(line || (pickup && dropoff ? [pickup, dropoff] : null)) && (
        <Polyline
          positions={(line || [pickup, dropoff]).map((p) => [p.lat, p.lng])}
          color="#D01A4D"
          dashArray="8"
          weight={4}
        />
      )}
    </MapContainer>
  );
}
