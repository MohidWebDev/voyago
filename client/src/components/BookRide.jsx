import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight, Building2, Car, CarTaxiFront, Crosshair, GraduationCap, Home, Lock, MapPin,
  Minus, Navigation, Plus, Route as RouteIcon, ShieldCheck, Bike, X, User,
} from 'lucide-react';
import { api } from '../api';
import { reverseGeocode } from '../geo';
import { useAuth } from '../context/AuthContext';
import MapPicker from './MapPicker';
import PlaceSearch from './PlaceSearch';
import Rating from './Rating';

const VEHICLES = [
  { id: 'car', name: 'Comfort Car', tag: 'AC', icon: Car },
  { id: 'rickshaw', name: 'Rickshaw', tag: 'Covered', icon: CarTaxiFront },
  { id: 'bike', name: 'Pink Scooty', tag: 'Eco', icon: Bike },
];

const SHORTCUTS = [
  { key: 'home', label: 'Home', icon: Home },
  { key: 'office', label: 'Office', icon: Building2 },
  { key: 'uni', label: 'University', icon: GraduationCap },
];

export default function BookRide({ onCreated }) {
  const { user, refreshUser } = useAuth();
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [mode, setMode] = useState('pickup'); // which field a map tap fills
  const [estimate, setEstimate] = useState(null);
  const [nearby, setNearby] = useState(null);
  const [vehicle, setVehicle] = useState('car');
  const [offer, setOffer] = useState('');
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [map, setMap] = useState(null);

  const setPoint = useCallback((which, point) => {
    setError('');
    setHint('');
    if (which === 'pickup') { setPickup(point); setDropoff((d) => { if (!d) setMode('dropoff'); return d; }); }
    else setDropoff(point);
  }, []);

  const locate = useCallback((quiet) => {
    if (!navigator.geolocation) return quiet || setError('Geolocation is not supported');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setPoint('pickup', { lat, lng, address: 'Finding address…' });
        reverseGeocode(lat, lng).then((address) => setPoint('pickup', { lat, lng, address }));
      },
      () => quiet || setError('Could not get your location. Tap the map instead.')
    );
  }, [setPoint]);

  // Pre-fill pickup from GPS only if location access was already granted (no surprise prompt)
  useEffect(() => {
    navigator.permissions?.query({ name: 'geolocation' })
      .then((r) => { if (r.state === 'granted') locate(true); })
      .catch(() => {});
  }, [locate]);

  // Fare estimate once both points are set
  useEffect(() => {
    if (!pickup || !dropoff) { setEstimate(null); return; }
    api('/rides/estimate', { method: 'POST', body: { pickup, dropoff } })
      .then(setEstimate)
      .catch((e) => setError(e.message));
  }, [pickup, dropoff]);

  // Captains around the pickup (markers, ETAs), refreshed every 15 s
  useEffect(() => {
    if (!pickup) { setNearby(null); return; }
    const load = () =>
      api('/rides/nearby', { method: 'POST', body: { lat: pickup.lat, lng: pickup.lng } })
        .then(setNearby).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [pickup?.lat, pickup?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Start the offer at the suggested fare whenever it changes
  useEffect(() => {
    if (estimate) setOffer(String(estimate.fares[vehicle]));
  }, [estimate, vehicle]);

  const onMapPick = async (lat, lng) => {
    const which = mode;
    setPoint(which, { lat, lng, address: 'Finding address…' });
    const address = await reverseGeocode(lat, lng);
    setPoint(which, { lat, lng, address });
  };

  // Shortcut chips: go there if saved, otherwise save the current destination
  const useShortcut = async (key, label) => {
    setError('');
    const saved = user.savedPlaces?.[key];
    if (saved?.address) return setPoint('dropoff', { ...saved });
    if (!dropoff || dropoff.address === 'Finding address…')
      return setHint(`Choose a destination first, then tap ${label} to save it.`);
    try {
      await api(`/places/${key}`, { method: 'PUT', body: dropoff });
      await refreshUser();
      setHint(`Saved as ${label}.`);
    } catch (e) { setError(e.message); }
  };
  const removeShortcut = async (key) => {
    try { await api(`/places/${key}`, { method: 'DELETE' }); await refreshUser(); } catch (e) { setError(e.message); }
  };

  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      const { ride } = await api('/rides', {
        method: 'POST',
        body: { pickup, dropoff, vehicleType: vehicle, offeredFare: Number(offer) },
      });
      onCreated(ride);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const bump = (d) => setOffer(String(Math.max(50, (Number(offer) || 0) + d)));
  const ready = pickup && dropoff && estimate && Number(offer) >= 50;
  const near = nearby?.nearest;
  const captains = nearby?.drivers || [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
      {/* Map (first on phones so it can be tapped) */}
      <div className="order-first min-w-0 space-y-4 lg:order-last">
        <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
          <MapPicker height={520} className="!rounded-[2rem] max-lg:!h-[320px]" zoomControl={false} onMap={setMap}
            pickup={pickup} dropoff={dropoff} captains={captains} onPick={onMapPick}
            pickupLabel="Pickup" dropoffLabel={estimate ? `Drop-off · ${estimate.durationMin} min` : 'Drop-off'} />

          <div className="pointer-events-none absolute right-4 top-4 z-[500] flex flex-col items-end gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold shadow">
              <span className="h-2 w-2 rounded-full bg-mint-dark" /> 100% Female Verified Corridor
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-medium shadow">
              <Crosshair size={13} className="text-brand" />
              {pickup ? `${captains.length} Captain${captains.length === 1 ? '' : 's'} nearby` : 'Set a pickup to see captains'}
            </span>
          </div>

          <a href="tel:1099"
            className="absolute bottom-4 left-4 z-[500] rounded-full bg-brand-dark px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-brand">
            SOS HELPLINE 1099
          </a>

          <div className="absolute bottom-4 right-4 z-[500] flex flex-col gap-2">
            <button onClick={() => locate()} aria-label="Use my location"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand shadow hover:bg-brand-light">
              <Crosshair size={18} />
            </button>
            <div className="overflow-hidden rounded-full bg-white shadow">
              <button onClick={() => map?.zoomIn()} aria-label="Zoom in" className="flex h-10 w-10 items-center justify-center hover:bg-brand-light"><Plus size={18} /></button>
              <button onClick={() => map?.zoomOut()} aria-label="Zoom out" className="flex h-10 w-10 items-center justify-center hover:bg-brand-light"><Minus size={18} /></button>
            </div>
          </div>
        </div>

        {estimate && (
          <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-dark"><RouteIcon size={20} /></span>
            <div>
              <p className="text-xs text-gray-500">Estimated Distance</p>
              <p className="font-bold">{estimate.distanceKm} km ({estimate.durationMin} min)</p>
            </div>
          </div>
        )}
      </div>

      {/* Booking panel */}
      <div className="min-w-0 space-y-4">
        <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1.5 text-sm font-semibold text-brand">
            <ShieldCheck size={14} /> Secure Dispatch
          </span>
          <h2 className="mt-3 text-2xl font-extrabold">Where would you like to go?</h2>

          <div className="mt-4 space-y-3 rounded-2xl bg-lavender/60 p-4">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-2 text-brand"><span className="h-2.5 w-2.5 rounded-full bg-mint-dark" /> Pickup Point</span>
                <button type="button" onClick={() => locate()} className="flex items-center gap-1 text-brand hover:underline">
                  <Crosshair size={13} /> Use GPS
                </button>
              </div>
              <PlaceSearch id="pickup" placeholder="Search or tap the map" icon={Navigation} value={pickup?.address}
                active={mode === 'pickup'} onFocus={() => setMode('pickup')} onSelect={(p) => setPoint('pickup', p)} />
            </div>
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-brand">
                <span className="h-2.5 w-2.5 rounded-full bg-brand" /> Destination
              </div>
              <PlaceSearch id="dropoff" placeholder="Where to?" icon={MapPin} value={dropoff?.address}
                active={mode === 'dropoff'} onFocus={() => setMode('dropoff')} onSelect={(p) => setPoint('dropoff', p)} />
            </div>
            <p className="text-xs text-gray-500">
              Tap the map to set your <b>{mode === 'pickup' ? 'pickup' : 'destination'}</b>, or search above.
            </p>
          </div>

          <p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-gray-500">Quick shortcuts</p>
          <div className="flex flex-wrap gap-2">
            {SHORTCUTS.map(({ key, label, icon: Icon }) => {
              const saved = user.savedPlaces?.[key]?.address;
              return (
                <span key={key} className={`inline-flex items-center rounded-full text-sm font-medium ${saved ? 'bg-lavender/80' : 'border border-dashed border-brand/40'}`}>
                  <button type="button" onClick={() => useShortcut(key, label)}
                    title={saved ? `Go to ${saved}` : `Save your destination as ${label}`}
                    className="flex items-center gap-2 px-4 py-2">
                    <Icon size={15} className="text-brand" /> {saved ? label : `+ ${label}`}
                  </button>
                  {saved && (
                    <button type="button" onClick={() => removeShortcut(key)} aria-label={`Remove ${label}`}
                      className="mr-2 text-gray-400 hover:text-red-600"><X size={14} /></button>
                  )}
                </span>
              );
            })}
          </div>
          {hint && <p className="mt-2 text-xs text-gray-600">{hint}</p>}

          <p className="mb-2 mt-5 text-xs font-bold uppercase tracking-wide text-gray-500">Choose safe vehicle</p>
          <div className="grid grid-cols-3 gap-2">
            {VEHICLES.map(({ id, name, tag, icon: Icon }) => {
              const n = nearby?.byType?.[id];
              return (
                <button key={id} type="button" onClick={() => setVehicle(id)}
                  className={`rounded-2xl p-3 text-left transition ${vehicle === id ? 'bg-brand-light ring-2 ring-brand' : 'bg-lavender/70 hover:bg-brand-light/60'}`}>
                  <div className="flex items-center justify-between">
                    <Icon size={22} className="text-brand" />
                    <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-gray-600">{tag}</span>
                  </div>
                  <p className="mt-3 text-sm font-bold">{name}</p>
                  <div className="mt-2 flex items-end justify-between text-xs">
                    <span className="font-bold text-brand">{estimate ? `PKR ${estimate.fares[id]}` : 'PKR –'}</span>
                    <span className="text-gray-500">{n?.etaMin ? `${n.etaMin}m` : '–'}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {estimate && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-lavender/60 p-3">
              <div>
                <p className="text-sm font-semibold">Your offer (PKR)</p>
                <p className="text-xs text-gray-500">Suggested PKR {estimate.fares[vehicle]}. Captains can accept or counter.</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => bump(-10)} aria-label="Decrease offer"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm hover:bg-brand-light"><Minus size={16} /></button>
                <input type="number" min="50" step="10" value={offer} onChange={(e) => setOffer(e.target.value)}
                  className="w-20 rounded-full bg-white py-2 text-center font-bold shadow-sm outline-none" />
                <button type="button" onClick={() => bump(10)} aria-label="Increase offer"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm hover:bg-brand-light"><Plus size={16} /></button>
              </div>
            </div>
          )}

          {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button onClick={submit} disabled={!ready || busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
            {busy ? 'Requesting…' : <>Confirm Pickup &amp; View Female Captains <ArrowRight size={18} /></>}
          </button>
          <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-gray-600">
            <Lock size={13} className="shrink-0 text-mint-dark" /> Live WhatsApp Route Share with Kin • 24/7 Command Center (1099)
          </p>
        </div>

        {near && (
          <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand">
              <User size={22} />
              <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-mint-dark" />
            </span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold">Captain {near.name} <Rating value={near.rating} /></p>
              <p className="truncate text-xs text-gray-600 capitalize">
                {[near.vehicle?.model, near.vehicle?.number && `(${near.vehicle.number})`].filter(Boolean).join(' ') || near.vehicle?.type}
                {' • '}{near.trips} trip{near.trips === 1 ? '' : 's'}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">{near.etaMin} min away</span>
          </div>
        )}
      </div>
    </div>
  );
}
