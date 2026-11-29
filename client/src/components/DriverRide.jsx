import { useRef, useState } from 'react';
import {
  Banknote, Check, Clock, Gauge, KeyRound, MapPin, Navigation, Phone, Route as RouteIcon, ShieldCheck,
  Siren, X, Car, LocateFixed, ExternalLink,
} from 'lucide-react';
import { api } from '../api';
import { distanceKm, etaMinutes, formatDistance } from '../geo';
import { tripCode } from '../receipt';
import MapPicker from './MapPicker';
import MapControls from './MapControls';
import Rating from './Rating';
import { useAuth } from '../context/AuthContext';

const short = (a) => a.split(',').slice(0, 2).join(',');
const navLink = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

const STEPS = ['Heading to Pickup', 'Arrived', 'Start Ride', 'Collect'];
const STEP_OF = { accepted: 0, arrived: 1, in_progress: 2 };
const ACTION = {
  accepted: { status: 'arrived', label: 'I Have Arrived' },
  arrived: { status: 'in_progress', label: 'Start Ride' },
  in_progress: { status: 'completed', label: 'Complete Ride' },
};
const CHIP = { accepted: 'Heading to Pickup', arrived: 'Waiting at Pickup', in_progress: 'On Trip' };

// Four boxes for the passenger's start PIN
function PinInput({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(4, ' ').split('');
  const setAt = (i, ch) => {
    const arr = digits.map((d) => (d === ' ' ? '' : d));
    arr[i] = ch;
    onChange(arr.join('').slice(0, 4));
  };
  return (
    <div className="flex items-center gap-2 sm:gap-4">
      {[0, 1, 2, 3].map((i) => (
        <input key={i} ref={(el) => (refs.current[i] = el)} inputMode="numeric" maxLength={1} disabled={disabled}
          aria-label={`PIN digit ${i + 1}`} autoComplete="off" value={digits[i].trim()}
          onChange={(e) => {
            const ch = e.target.value.replace(/\D/g, '').slice(-1);
            if (!ch) return setAt(i, '');
            setAt(i, ch);
            refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !digits[i].trim()) refs.current[i - 1]?.focus(); }}
          onPaste={(e) => {
            const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
            if (t) { e.preventDefault(); onChange(t); refs.current[Math.min(t.length, 3)]?.focus(); }
          }}
          className="h-14 w-full max-w-[4.5rem] rounded-lg bg-lavender/80 text-center text-3xl font-extrabold outline-none ring-brand focus:ring-2 disabled:opacity-50 sm:h-16" />
      ))}
    </div>
  );
}

export default function DriverRide({ ride, myPos, onChange }) {
  const { user } = useAuth();
  const [map, setMap] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pin, setPin] = useState('');
  const v = user.vehicle || {};

  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const pickup = { lat: plat, lng: plng };
  const dropoff = { lat: dlat, lng: dlng };
  const inRide = ride.status === 'in_progress';
  const target = inRide ? dropoff : pickup;
  const next = ACTION[ride.status];
  const step = STEP_OF[ride.status];
  const canCancel = ride.status === 'accepted' || ride.status === 'arrived';
  const km = myPos ? distanceKm(myPos, target) : null;
  const eta = km != null ? etaMinutes(km) : null;
  const speed = myPos?.speed != null ? Math.round(myPos.speed * 3.6) : null;
  const pinNeeded = ride.status === 'arrived';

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
      try {
        const d = await api(`/rides/${ride._id}/status`, { method: 'PATCH', body });
        setPin('');
        return d.ride;
      } catch (e) {
        if (next.status === 'in_progress') setPin('');
        throw e;
      }
    });

  const cancel = () =>
    run(async () => {
      if (!window.confirm('Cancel this ride?')) return ride;
      const d = await api(`/rides/${ride._id}/driver-cancel`, { method: 'PATCH' });
      return d.ride;
    });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      {/* Summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Navigation size={26} /></span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-gray-600">#{tripCode(ride)}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/60 px-3 py-1 font-bold text-mint-dark">
                <span className="h-2 w-2 rounded-full bg-mint-dark" /> {CHIP[ride.status]}
              </span>
            </p>
            <p className="mt-1 text-lg font-extrabold">
              {short(ride.pickup.address)} <span className="text-gray-400">→</span> {short(ride.dropoff.address)}{' '}
              <span className="text-sm font-normal text-gray-500">({ride.distanceKm} km)</span>
            </p>
          </div>
        </div>
        {eta != null && (
          <span className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-2 text-sm">
            <Clock size={18} className="text-brand" />
            <span><span className="block text-xs text-gray-500">{inRide ? 'Arriving at Destination' : 'Arriving at Pickup'}</span>
              <b>{eta} min{eta === 1 ? '' : 's'}</b> • {formatDistance(km)}</span>
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Map + live numbers */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
            <MapPicker height={560} className="!rounded-[2rem]" zoomControl={false} onMap={setMap}
              pickup={pickup} dropoff={dropoff} driver={myPos ? { lat: myPos.lat, lng: myPos.lng } : null}
              line={myPos ? [myPos, target] : undefined} fitKey={ride.status}
              pickupLabel="Pickup" dropoffLabel="Destination" />

            <div className="absolute left-4 top-4 z-[500] max-w-[85%] rounded-2xl bg-white p-4 shadow-lg sm:max-w-sm">
              <p className="text-[11px] font-bold uppercase tracking-wide text-brand">{inRide ? 'Next stop: Destination' : 'Next stop: Pickup'}</p>
              <p className="mt-1 font-extrabold">{short(target === pickup ? ride.pickup.address : ride.dropoff.address)}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {speed != null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-3 py-1.5 font-semibold"><Gauge size={13} /> {speed} km/h</span>
                )}
                <a href={navLink(target)} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1.5 font-semibold text-brand hover:bg-pink-200">
                  <ExternalLink size={13} /> Open Maps
                </a>
              </div>
            </div>

            <MapControls map={map} bottom="bottom-16" onLocate={() => map?.setView([(myPos || target).lat, (myPos || target).lng], 16)} />
            <span className="absolute bottom-4 left-4 z-[500] inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow">
              <Car size={16} /> {v.model || v.type}
              {v.number && <span className="rounded bg-lavender px-2 font-mono text-xs">{v.number}</span>}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Distance Remaining</p>
              <p className="text-2xl font-extrabold">{km != null ? formatDistance(km) : '–'}</p>
              <p className="text-xs text-mint-dark">{inRide ? 'To destination' : 'To pickup'}</p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-xs text-gray-500">Estimated Arrival</p>
              <p className="text-2xl font-extrabold">{eta != null ? `${eta} Min${eta === 1 ? '' : 's'}` : '–'}</p>
              <p className="text-xs text-mint-dark">Based on your live GPS</p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="min-w-0 space-y-4">
          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-xl font-extrabold text-brand">
                  {(ride.passenger?.name || '?')[0]}
                </span>
                <div>
                  <p className="text-xl font-extrabold">{ride.passenger?.name}</p>
                  <p className="text-sm"><Rating value={ride.passenger?.rating} />
                    <span className="text-gray-500"> • {ride.passengerRides ?? 0} completed ride{ride.passengerRides === 1 ? '' : 's'}</span></p>
                </div>
              </div>
              <a href={`tel:${ride.passenger?.phone}`} aria-label="Call passenger"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-lavender text-brand hover:bg-brand-light"><Phone size={18} /></a>
            </div>
            <div className="mt-4 flex gap-3 rounded-2xl bg-lavender/60 p-4 text-sm">
              <MapPin size={18} className="mt-0.5 shrink-0 text-brand" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand">Pickup Point</p>
                <p className="font-semibold">{ride.pickup.address}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wide text-gray-500">TOTAL FARE TO COLLECT</p>
                <p className="text-5xl font-extrabold text-brand">PKR {ride.finalFare}</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-mint/60 px-4 py-2 text-sm font-semibold text-mint-dark">
                <Banknote size={16} /> Cash on Dropoff
              </span>
            </div>
            <p className="mt-3 text-sm text-gray-600">Collect exact cash of <b>Rs. {ride.finalFare}</b> at the destination.</p>
          </div>

          {!inRide && (
            <div className="rounded-[2rem] bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-extrabold"><KeyRound size={18} /> Passenger 4-Digit Safety PIN</p>
                <span className="flex items-center gap-1 text-xs font-semibold text-mint-dark"><ShieldCheck size={14} /> PIN Match Required</span>
              </div>
              <PinInput value={pin} onChange={setPin} disabled={!pinNeeded} />
              <p className="mt-3 text-xs text-gray-500">
                {pinNeeded
                  ? 'Ask the passenger for her PIN when she enters the vehicle, before starting the trip.'
                  : 'Available once you have arrived at the pickup point.'}
              </p>
            </div>
          )}

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <ol className="mb-5 grid grid-cols-4 gap-1 text-center text-xs">
              {STEPS.map((label, i) => {
                const done = i < step;
                const current = i === step;
                return (
                  <li key={label} className="flex flex-col items-center gap-2">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${current ? 'bg-brand text-white shadow-lg shadow-brand/40' : done ? 'bg-mint-dark text-white' : 'bg-lavender text-gray-500'}`}>
                      {done ? <Check size={16} /> : i + 1}
                    </span>
                    <span className={current ? 'font-semibold text-brand' : 'text-gray-500'}>
                      {i === 3 ? `Collect PKR ${ride.finalFare}` : label}
                    </span>
                  </li>
                );
              })}
            </ol>

            {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button onClick={advance} disabled={busy || (pinNeeded && pin.length !== 4)}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-brand py-5 text-lg font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
              {ride.status === 'accepted' ? <LocateFixed size={20} /> : <RouteIcon size={20} />} {next.label}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {canCancel ? (
              <button onClick={cancel} disabled={busy}
                className="flex items-center justify-center gap-2 rounded-full bg-lavender py-4 text-sm font-semibold hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
                <X size={16} /> Cancel Trip
              </button>
            ) : <span />}
            <a href="tel:1099"
              className={`flex items-center justify-center gap-2 rounded-full bg-brand py-4 text-sm font-bold text-white hover:bg-brand-dark ${canCancel ? '' : 'col-span-2'}`}>
              <Siren size={16} /> 1099 SOS / Police 15
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
