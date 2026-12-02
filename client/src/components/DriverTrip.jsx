import { useMemo, useState } from 'react';
import { useConfirm } from './ConfirmDialog';
import {
  Banknote, Check, Clock, ExternalLink, KeyRound, MapPin, Navigation, Phone, Route as RouteIcon, ShieldCheck, Users, X, Car,
} from 'lucide-react';
import { api } from '../api';
import { distanceKm, etaMinutes, formatDistance } from '../geo';
import MapPicker from './MapPicker';
import MapControls from './MapControls';
import Rating from './Rating';
import PinInput from './PinInput';
import RatePrompt from './RatePrompt';
import { useAuth } from '../context/AuthContext';
import { vehicleName } from '../vehicles';

const short = (a) => a.split(',').slice(0, 2).join(',');
const first = (n = '') => n.split(' ')[0];
const navLink = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
const pt = (place) => ({ lat: place.location.coordinates[1], lng: place.location.coordinates[0] });

const CHIP = {
  accepted: { text: 'Heading to pickup', cls: 'bg-lavender text-gray-700' },
  arrived: { text: 'Waiting at pickup', cls: 'bg-amber-100 text-amber-800' },
  in_progress: { text: 'On trip', cls: 'bg-mint/60 text-mint-dark' },
  completed: { text: 'Dropped off', cls: 'bg-brand-light text-brand' },
};
const ACTIVE = ['accepted', 'arrived', 'in_progress'];

// One passenger on the trip, with the controls for her stage
function RiderCard({ ride, count, onChange }) {
  const confirm = useConfirm();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(false);
  const p = ride.passenger || {};
  const chip = CHIP[ride.status];
  const started = ride.status === 'in_progress' || ride.status === 'completed';

  const run = async (fn) => {
    setError('');
    setBusy(true);
    try { await fn(); await onChange(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const setStatus = (status, extra = {}) => run(() => api(`/rides/${ride._id}/status`, { method: 'PATCH', body: { status, ...extra } }).then(() => setPin('')));
  const cancel = async () => {
    const yes = await confirm({ title: `Cancel ${first(p.name)}'s ride?`, message: 'She will be told you cancelled and her seat will be freed.', confirmText: 'Cancel Ride', cancelText: 'Keep Ride', danger: true });
    if (yes) run(() => api(`/rides/${ride._id}/driver-cancel`, { method: 'PATCH' }));
  };
  const drop = async () => {
    const yes = await confirm({ title: `Drop off ${first(p.name)}?`, message: `Collect Rs ${ride.finalFare} in cash from her.`, confirmText: 'Drop Off', cancelText: 'Not Yet' });
    if (yes) setStatus('completed');
  };
  const collect = () => run(() => api(`/rides/${ride._id}/collected`, { method: 'POST' }));

  return (
    <div className="rounded-[2rem] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-lg font-extrabold text-brand">{(p.name || '?')[0]}</span>
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold">{p.name}</p>
            <p className="text-xs"><Rating value={p.rating} /> <span className="text-gray-500">• {ride.passengerRides ?? 0} completed ride{ride.passengerRides === 1 ? '' : 's'}</span></p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${chip.cls}`}>{chip.text}</span>
          {ride.status !== 'completed' && (
            <a href={`tel:${p.phone}`} aria-label={`Call ${first(p.name)}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-lavender text-brand hover:bg-brand-light"><Phone size={16} /></a>
          )}
        </div>
      </div>

      <div className="mt-3 rounded-2xl bg-lavender/50 p-3 text-sm">
        <p className="flex gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-mint-dark" /><span><b className="text-[10px] uppercase text-gray-500">Pickup</b> {short(ride.pickup.address)}</span></p>
        <p className="mt-1 flex gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-brand" /><span><b className="text-[10px] uppercase text-gray-500">Drop-off</b> {short(ride.dropoff.address)}</span></p>
      </div>

      <p className="mt-3 flex items-center justify-between text-sm">
        <span className="text-gray-600">
          {ride.status === 'completed' ? 'Collect from her' : started ? 'Her fare' : count > 1 ? 'Her share (estimate)' : 'Her fare'}
        </span>
        <b className="text-xl text-brand">{started ? '' : count > 1 ? '≈ ' : ''}PKR {ride.finalFare}</b>
      </p>

      {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {ride.status === 'accepted' && (
        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
          <button disabled={busy} onClick={() => setStatus('arrived')} className="btn !rounded-full">I Have Arrived</button>
          <button disabled={busy} onClick={cancel} className="rounded-full bg-lavender px-4 text-sm font-semibold hover:bg-red-50 hover:text-red-600">Cancel</button>
        </div>
      )}

      {ride.status === 'arrived' && (
        <div className="mt-3 space-y-3">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold"><KeyRound size={14} /> Ask {first(p.name)} for her 4-digit PIN</p>
            <PinInput value={pin} onChange={setPin} />
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button disabled={busy || pin.length !== 4} onClick={() => setStatus('in_progress', { pin })} className="btn !rounded-full">Start Ride</button>
            <button disabled={busy} onClick={cancel} className="rounded-full bg-lavender px-4 text-sm font-semibold hover:bg-red-50 hover:text-red-600">Cancel</button>
          </div>
        </div>
      )}

      {ride.status === 'in_progress' && (
        <button disabled={busy} onClick={drop} className="btn mt-3 !rounded-full">Drop Off {first(p.name)}</button>
      )}

      {ride.status === 'completed' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {ride.collectedAt ? (
            <p className="flex items-center justify-center gap-2 rounded-full bg-mint/50 py-3 text-sm font-semibold text-mint-dark"><Check size={16} /> Cash collected</p>
          ) : (
            <button disabled={busy} onClick={collect} className="flex items-center justify-center gap-2 rounded-full bg-mint-dark py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"><Banknote size={16} /> Cash Collected</button>
          )}
          {ride.rated ? (
            <p className="flex items-center justify-center rounded-full bg-lavender py-3 text-sm text-gray-600">Rated ✓</p>
          ) : (
            <button onClick={() => setRating(true)} className="rounded-full bg-lavender py-3 text-sm font-semibold text-brand hover:bg-brand-light">Rate passenger</button>
          )}
        </div>
      )}

      {rating && <RatePrompt ride={ride} who={p.name || 'your passenger'} onClose={(saved) => { setRating(false); if (saved) onChange(); }} />}
    </div>
  );
}

// The captain's screen while she carries several passengers: everyone's stage, her next stop, and the fare
export default function DriverTrip({ trip, rides, myPos, onChange }) {
  const { user } = useAuth();
  const [map, setMap] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const v = user.vehicle || {};

  const live = rides.filter((r) => ACTIVE.includes(r.status));
  const waiting = live.filter((r) => r.status !== 'in_progress'); // still to be picked up
  const riding = live.filter((r) => r.status === 'in_progress');
  const allDone = live.length === 0;
  const unsettled = rides.filter((r) => r.status === 'completed' && !r.collectedAt).length;

  // Next stop: the nearest passenger still to be picked up, otherwise the nearest drop-off
  const next = useMemo(() => {
    const dist = (place) => (myPos ? distanceKm(myPos, pt(place)) : 0);
    if (waiting.length) {
      const r = [...waiting].sort((a, b) => dist(a.pickup) - dist(b.pickup))[0];
      return { kind: 'pickup', ride: r, point: pt(r.pickup), label: short(r.pickup.address) };
    }
    if (riding.length) {
      const r = [...riding].sort((a, b) => dist(a.dropoff) - dist(b.dropoff))[0];
      return { kind: 'dropoff', ride: r, point: pt(r.dropoff), label: short(r.dropoff.address) };
    }
    return null;
  }, [waiting, riding, myPos]);

  const km = next && myPos ? distanceKm(myPos, next.point) : null;
  const eta = km != null ? etaMinutes(km) : null;
  const fitKey = rides.map((r) => `${r._id}:${r.status}`).join('|');
  // Map: the next stop as the main pin, the other pickups as labelled dots, the shared destination as the drop-off pin
  const others = waiting.filter((r) => r !== next?.ride).map((r) => ({ ...pt(r.pickup), label: `${first(r.passenger?.name)} (pickup)` }));
  const dropPoint = pt((riding[0] || live[0] || rides[0]).dropoff);

  const finish = async () => {
    setError('');
    setBusy(true);
    try {
      if (trip && unsettled) await api(`/drivers/trip/${trip._id}/finish`, { method: 'POST' });
      await onChange(true);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <div data-reveal-group className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      {/* Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Users size={26} /></span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/60 px-3 py-1 font-bold text-mint-dark">Shared trip • {rides.length} rider{rides.length === 1 ? '' : 's'}</span>
              {trip && <span className="rounded-full bg-lavender px-3 py-1 font-semibold text-gray-700">{trip.seatsTaken}/{trip.capacity} seats</span>}
              <span className="rounded-full bg-lavender px-3 py-1 font-semibold text-gray-700">{vehicleName(trip?.vehicleType || v.type)}</span>
            </p>
            <p className="mt-1 text-lg font-extrabold">{short(rides[0].pickup.address)} <span className="text-gray-400">→</span> {short(rides[0].dropoff.address)}</p>
          </div>
        </div>
        {eta != null && next && (
          <span className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-2 text-sm">
            <Clock size={18} className="text-brand" />
            <span><span className="block text-xs text-gray-500">Next: {next.kind === 'pickup' ? `pick up ${first(next.ride.passenger?.name)}` : `drop off ${first(next.ride.passenger?.name)}`}</span>
              <b>{eta} min{eta === 1 ? '' : 's'}</b> • {formatDistance(km)}</span>
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Map and totals */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
            <MapPicker height={520} className="!rounded-[2rem]" zoomControl={false} onMap={setMap}
              pickup={next?.kind === 'pickup' ? next.point : undefined} dropoff={dropPoint}
              driver={myPos ? { lat: myPos.lat, lng: myPos.lng } : null} captains={others}
              line={myPos && next ? [myPos, next.point] : undefined} fitKey={fitKey}
              pickupLabel={next?.kind === 'pickup' ? `Pick up ${first(next.ride.passenger?.name)}` : undefined} dropoffLabel="Drop-off" />
            {next && (
              <div className="absolute left-4 top-4 z-[500] max-w-[85%] rounded-2xl bg-white p-4 shadow-lg sm:max-w-sm">
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand">Next stop: {next.kind === 'pickup' ? 'pickup' : 'drop-off'}</p>
                <p className="mt-1 font-extrabold">{next.label}</p>
                <a href={navLink(next.point)} target="_blank" rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1.5 text-xs font-semibold text-brand hover:bg-pink-200">
                  <ExternalLink size={13} /> Open Maps
                </a>
              </div>
            )}
            <MapControls map={map} bottom="bottom-16" onLocate={() => map?.setView([(myPos || dropPoint).lat, (myPos || dropPoint).lng], 15)} />
            <span className="absolute bottom-4 left-4 z-[500] inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow">
              <Car size={16} /> {v.model || vehicleName(v.type)}
              {v.number && <span className="rounded bg-lavender px-2 font-mono text-xs">{v.number}</span>}
            </span>
          </div>

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold tracking-wide text-gray-500">TRIP FARE (YOUR TOTAL)</p>
                <p className="text-5xl font-extrabold text-brand">PKR {trip ? trip.baseFare : rides.reduce((t, r) => t + (r.finalFare || 0), 0)}</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-mint/60 px-4 py-2 text-sm font-semibold text-mint-dark"><Banknote size={16} /> Cash on Dropoff</span>
            </div>
            <p className="mt-3 text-sm text-gray-600">
              The trip fare is divided equally between the passengers whose rides have started. You collect each passenger&apos;s share in cash when you drop her off, and the shares always add up to the trip fare.
            </p>
            <p className="mt-2 flex items-center gap-2 text-xs text-gray-500"><RouteIcon size={14} /> {rides.length} rider{rides.length === 1 ? '' : 's'}: {waiting.length} to pick up, {riding.length} on board, {rides.filter((r) => r.status === 'completed').length} dropped off</p>
          </div>
        </div>

        {/* Passengers */}
        <div className="min-w-0 space-y-4">
          {rides.map((r) => <RiderCard key={r._id} ride={r} count={rides.length} onChange={onChange} />)}

          {allDone && (
            <div className="rounded-[2rem] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-2 font-extrabold"><ShieldCheck size={18} className="text-mint-dark" /> Everyone has been dropped off</p>
              <p className="mt-1 text-sm text-gray-600">
                {unsettled ? `Confirm the cash from ${unsettled} passenger${unsettled === 1 ? '' : 's'} above, or finish now if you have collected all of it.` : 'All cash is confirmed. You are ready for your next trip.'}
              </p>
              {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              <button onClick={finish} disabled={busy} className="btn mt-4 !rounded-full">{busy ? 'Finishing…' : 'Finish Trip'}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
