import { useEffect, useState } from 'react';
import { api } from '../api';
import MapPicker from './MapPicker';

const STATUS_TEXT = {
  requested: 'Finding drivers near you…',
  accepted: 'A driver is on the way',
  arrived: 'Your driver has arrived',
  in_progress: 'Ride in progress',
};

export default function ActiveRide({ ride, onChange }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Poll for status changes (replaced by sockets in a later phase)
  useEffect(() => {
    const t = setInterval(() => {
      api(`/rides/${ride._id}`).then((d) => onChange(d.ride)).catch(() => {});
    }, 4000);
    return () => clearInterval(t);
  }, [ride._id, onChange]);

  const cancel = async () => {
    if (!window.confirm('Cancel this ride?')) return;
    setBusy(true);
    try {
      const d = await api(`/rides/${ride._id}/cancel`, { method: 'PATCH' });
      onChange(d.ride);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const canCancel = ['requested', 'accepted', 'arrived'].includes(ride.status);

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white p-4 text-center shadow">
        {ride.status === 'requested' && (
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand" />
        )}
        <p className="text-lg font-semibold">{STATUS_TEXT[ride.status]}</p>
        {ride.status === 'requested' && (
          <p className="text-sm text-gray-500">Drivers will send you offers soon.</p>
        )}
      </div>

      <MapPicker pickup={{ lat: plat, lng: plng }} dropoff={{ lat: dlat, lng: dlng }} height={240} />

      <div className="space-y-1 rounded-xl bg-white p-4 text-sm shadow">
        <p>📍 {ride.pickup.address}</p>
        <p>🏁 {ride.dropoff.address}</p>
        <p className="capitalize">
          {ride.vehicleType} · {ride.distanceKm} km · Your offer: <b>Rs {ride.offeredFare}</b>
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {canCancel && (
        <button onClick={cancel} disabled={busy}
          className="w-full rounded-lg border border-red-500 py-2.5 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">
          Cancel ride
        </button>
      )}
    </div>
  );
}
