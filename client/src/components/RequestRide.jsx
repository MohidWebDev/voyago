import { useEffect, useState } from 'react';
import { api } from '../api';
import { reverseGeocode } from '../geo';
import MapPicker from './MapPicker';
import PlaceSearch from './PlaceSearch';

const VEHICLES = [
  { id: 'bike', label: 'Bike', icon: '🏍️' },
  { id: 'rickshaw', label: 'Rickshaw', icon: '🛺' },
  { id: 'car', label: 'Car', icon: '🚗' },
];

export default function RequestRide({ onCreated }) {
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [mode, setMode] = useState('pickup'); // which field a map tap fills
  const [estimate, setEstimate] = useState(null);
  const [vehicle, setVehicle] = useState('car');
  const [fare, setFare] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Recompute estimates whenever both points are set
  useEffect(() => {
    if (!pickup || !dropoff) { setEstimate(null); return; }
    api('/rides/estimate', { method: 'POST', body: { pickup, dropoff } })
      .then(setEstimate)
      .catch((e) => setError(e.message));
  }, [pickup, dropoff]);

  // Pre-fill fare with the suggestion when estimate/vehicle changes
  useEffect(() => {
    if (estimate) setFare(String(estimate.fares[vehicle]));
  }, [estimate, vehicle]);

  const setPoint = (which, point) => {
    setError('');
    which === 'pickup' ? setPickup(point) : setDropoff(point);
    if (which === 'pickup' && !dropoff) setMode('dropoff');
  };

  const onMapPick = async (lat, lng) => {
    const which = mode;
    setPoint(which, { lat, lng, address: 'Finding address…' });
    const address = await reverseGeocode(lat, lng);
    setPoint(which, { lat, lng, address });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return setError('Geolocation is not supported');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMode('pickup');
        const { latitude: lat, longitude: lng } = pos.coords;
        setPoint('pickup', { lat, lng, address: 'Finding address…' });
        reverseGeocode(lat, lng).then((address) => setPoint('pickup', { lat, lng, address }));
      },
      () => setError('Could not get your location. Tap the map instead.')
    );
  };

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const { ride } = await api('/rides', {
        method: 'POST',
        body: { pickup, dropoff, vehicleType: vehicle, offeredFare: Number(fare) },
      });
      onCreated(ride);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const suggested = estimate?.fares[vehicle];
  const ready = pickup && dropoff && estimate && Number(fare) >= 50;

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-xl bg-white p-4 shadow">
        <PlaceSearch label="📍 Pickup location" value={pickup?.address} active={mode === 'pickup'}
          onFocus={() => setMode('pickup')} onSelect={(p) => { setPoint('pickup', p); }}
          extra={<button type="button" onClick={useMyLocation} title="Use my location"
            className="rounded-lg border px-3 hover:bg-gray-100">🎯</button>} />
        <PlaceSearch label="🏁 Where to?" value={dropoff?.address} active={mode === 'dropoff'}
          onFocus={() => setMode('dropoff')} onSelect={(p) => setPoint('dropoff', p)} />
        <p className="text-xs text-gray-500">
          Tap the map to set your <b>{mode === 'pickup' ? 'pickup' : 'destination'}</b>, or search above.
        </p>
      </div>

      <MapPicker pickup={pickup} dropoff={dropoff} onPick={onMapPick} />

      {estimate && (
        <div className="space-y-3 rounded-xl bg-white p-4 shadow">
          <p className="text-sm text-gray-600">Estimated distance: <b>{estimate.distanceKm} km</b></p>
          <div className="grid grid-cols-3 gap-2">
            {VEHICLES.map((v) => (
              <button key={v.id} type="button" onClick={() => setVehicle(v.id)}
                className={`rounded-lg border p-2 text-center ${vehicle === v.id ? 'border-brand bg-green-50 ring-2 ring-brand' : 'border-gray-300'}`}>
                <div className="text-2xl">{v.icon}</div>
                <div className="text-sm font-medium">{v.label}</div>
                <div className="text-xs text-gray-500">Rs {estimate.fares[v.id]}</div>
              </button>
            ))}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Your offer (Rs)</label>
            <input className="input text-lg font-semibold" type="number" min="50" step="10"
              value={fare} onChange={(e) => setFare(e.target.value)} />
            <p className="mt-1 text-xs text-gray-500">
              Suggested: Rs {suggested}. Drivers can accept or counter your price.
            </p>
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="btn" disabled={!ready || busy} onClick={submit}>
        {busy ? 'Requesting…' : 'Find a driver'}
      </button>
    </div>
  );
}
