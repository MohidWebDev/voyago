import { useState } from 'react';
import { api } from '../api';
import MapPicker from './MapPicker';

const NEXT = {
  accepted: { status: 'arrived', label: "I've arrived at pickup" },
  arrived: { status: 'in_progress', label: 'Start ride' },
  in_progress: { status: 'completed', label: 'Complete ride' },
};

const TITLE = {
  accepted: 'Head to the pickup point',
  arrived: 'Waiting for the passenger',
  in_progress: 'Ride in progress, head to the destination',
};

const navLink = (lat, lng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export default function DriverRide({ ride, myPos, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pin, setPin] = useState('');
  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const next = NEXT[ride.status];
  const toPickup = ride.status === 'accepted' || ride.status === 'arrived';

  const run = async (fn) => {
    setError('');
    setBusy(true);
    try { onChange(await fn()); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const advance = () =>
    run(async () => {
      if (next.status === 'completed' && !window.confirm(`Complete the ride and collect Rs ${ride.finalFare}?`)) return ride;
      const body = { status: next.status };
      if (next.status === 'in_progress') body.pin = pin;
      const d = await api(`/rides/${ride._id}/status`, { method: 'PATCH', body });
      setPin('');
      return d.ride;
    });

  const cancel = () =>
    run(async () => {
      if (!window.confirm('Cancel this ride?')) return ride;
      const d = await api(`/rides/${ride._id}/driver-cancel`, { method: 'PATCH' });
      return d.ride;
    });

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white p-4 shadow">
        <p className="text-lg font-semibold">{TITLE[ride.status]}</p>
        <p className="mt-2 text-sm">Passenger: <b>{ride.passenger?.name}</b></p>
        <a href={`tel:${ride.passenger?.phone}`} className="text-sm text-brand underline">
          📞 {ride.passenger?.phone}
        </a>
        <p className="mt-2 text-sm">📍 {ride.pickup.address}</p>
        <p className="text-sm">🏁 {ride.dropoff.address}</p>
        <p className="mt-2 text-lg font-bold text-brand">Fare to collect: Rs {ride.finalFare}</p>
        <a target="_blank" rel="noreferrer"
          href={toPickup ? navLink(plat, plng) : navLink(dlat, dlng)}
          className="mt-2 inline-block text-sm text-blue-600 underline">
          🧭 Open navigation to {toPickup ? 'pickup' : 'destination'}
        </a>
      </div>

      <MapPicker height={260} driver={myPos} fitKey={ride.status}
        pickup={{ lat: plat, lng: plng }} dropoff={{ lat: dlat, lng: dlng }} />

      {error && <p className="text-sm text-red-600">{error}</p>}
      {ride.status === 'arrived' && (
        <div className="rounded-xl bg-white p-4 shadow">
          <label htmlFor="pin" className="mb-1 block text-sm font-semibold">Passenger&apos;s 4-digit start PIN</label>
          <input id="pin" inputMode="numeric" maxLength={4} placeholder="••••" value={pin} autoComplete="off"
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="input text-center font-mono text-2xl tracking-[0.5em]" />
          <p className="mt-1 text-xs text-gray-500">Ask her for the PIN shown on her screen before you start.</p>
        </div>
      )}
      {next && (
        <button className="btn" disabled={busy || (ride.status === 'arrived' && pin.length !== 4)} onClick={advance}>
          {next.label}
        </button>
      )}
      {toPickup && (
        <button onClick={cancel} disabled={busy}
          className="w-full rounded-lg border border-red-500 py-2.5 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
          Cancel ride
        </button>
      )}
    </div>
  );
}
