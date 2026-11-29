import { useEffect, useState } from 'react';
import { api } from '../api';
import { useSocketEvents } from '../context/SocketContext';
import MapPicker from './MapPicker';
import OffersList from './OffersList';
import Rating from './Rating';

const STATUS_TEXT = {
  requested: 'Finding drivers near you…',
  accepted: 'Your driver is on the way 🚗',
  arrived: 'Your driver has arrived! 📍',
  in_progress: 'Ride in progress',
};

export default function ActiveRide({ ride, onChange }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = () => api(`/rides/${ride._id}`).then((d) => onChange(d.ride)).catch(() => {});

  // Poll as a fallback; sockets handle the instant updates
  useEffect(() => {
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Live driver position: starts from the stored one, then follows socket updates
  const stored = ride.driver?.location?.coordinates;
  const [driverPos, setDriverPos] = useState(null);
  useEffect(() => {
    if (stored && !driverPos) setDriverPos({ lat: stored[1], lng: stored[0] });
  }, [stored?.[0], stored?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  useSocketEvents({
    'ride:updated': refresh,
    'ride:cancelled': refresh,
    'driver:location': (p) => p.rideId === ride._id && setDriverPos({ lat: p.lat, lng: p.lng }),
  });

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
  const d = ride.driver;

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-white p-4 text-center shadow">
        {ride.status === 'requested' && (
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand" />
        )}
        <p className="text-lg font-semibold">{STATUS_TEXT[ride.status]}</p>
      </div>

      {ride.status === 'requested' && <OffersList ride={ride} onAccepted={onChange} />}

      {ride.status !== 'requested' && d && (
        <div className="rounded-xl bg-white p-4 shadow">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-semibold">{d.name}</p>
              <Rating value={d.rating} count={d.ratingCount} />
              <p className="text-sm capitalize text-gray-600">
                {d.vehicle?.type} · {d.vehicle?.number}{d.vehicle?.model ? ` · ${d.vehicle.model}` : ''}
              </p>
            </div>
            <p className="text-xl font-bold text-brand">Rs {ride.finalFare}</p>
          </div>
          <a href={`tel:${d.phone}`} className="mt-3 block rounded-lg border border-brand py-2 text-center font-medium text-brand">
            📞 Call {d.phone}
          </a>
        </div>
      )}

      <MapPicker pickup={{ lat: plat, lng: plng }} dropoff={{ lat: dlat, lng: dlng }}
        driver={ride.status === 'requested' ? null : driverPos} fitKey={ride.status} height={260} />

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
