import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useConfirm } from './ConfirmDialog';
import {
  ArrowLeft, ArrowRight, BadgeCheck, CircleCheck, KeyRound, Mic, Navigation, Radar, Share2, ShieldCheck, Timer,
} from 'lucide-react';
import { api } from '../api';
import MapPicker from './MapPicker';
import MapControls from './MapControls';
import useCountdown from '../hooks/useCountdown';
import { vehicleIcon, vehicleName } from '../vehicles';

const WINDOW_MS = 5 * 60 * 1000;
const short = (a) => a.split(',').slice(0, 2).join(',');

const SHIELD = [
  { icon: KeyRound, title: 'Secret 4-Digit PIN', text: 'Required before engine starts' },
  { icon: Mic, title: 'Trip Audio Guard', text: 'Encrypted in-cabin safety link' },
  { icon: Share2, title: 'Live WhatsApp Track', text: 'Auto-shared with trusted family' },
];

// Waiting screen: the request is broadcast to nearby captains at its fixed fare, and the first
// captain who accepts is assigned (the parent switches screens when the ride becomes "accepted").
export default function FindingDrivers({ ride, onBack, onCancelled }) {
  const [map, setMap] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const left = useCountdown(ride.expiresAt);
  const secs = Math.ceil(left / 1000);
  const text = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
  const Icon = vehicleIcon(ride.vehicleType);

  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const pickup = { lat: plat, lng: plng };
  const dropoff = { lat: dlat, lng: dlng };

  const confirm = useConfirm();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const asking = useRef(false);

  const cancel = async (options, after) => {
    if (asking.current) return;
    asking.current = true;
    const yes = await confirm({ confirmText: 'Cancel Request', cancelText: 'Keep Waiting', danger: true, ...options });
    asking.current = false;
    if (!yes) return false;
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/cancel`, { method: 'PATCH' });
      after();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  const goBack = () => cancel(
    { title: 'Back to ride options?', message: 'This cancels your request to nearby captains. Your route stays, so you can pick a different ride.', confirmText: 'Yes, Cancel Request' },
    onBack
  );

  // The browser's back button asks the same question instead of silently leaving the page
  useEffect(() => {
    const keep = () => navigate(pathname, { state: { step: 'offer' } });
    keep(); // put a step in front, so "back" lands here first
    const onPop = () => { if (!asking.current) { keep(); goBack(); } };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      {/* Top bar */}
      <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
        <button onClick={goBack} disabled={busy}
          className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold text-brand shadow-sm hover:bg-brand-light">
          <ArrowLeft size={16} /> Back to Ride Options
        </button>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 rounded-full bg-white px-4 py-2 shadow-sm">
          <Navigation size={15} className="text-brand" />
          <span className="font-medium">{short(ride.pickup.address)}</span> <ArrowRight size={14} className="text-gray-400" />
          <span className="font-medium">{short(ride.dropoff.address)}</span>
          <span className="text-gray-500">• {ride.distanceKm} km •</span>
          <b className="text-brand">Fare: Rs. {ride.offeredFare}</b>
        </div>
        <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-mint/60 px-3 py-2 text-xs font-semibold text-mint-dark">
          <span className="h-2 w-2 animate-pulse rounded-full bg-mint-dark" /> Request sent to nearby captains
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Seeking */}
          <div className="rounded-[2rem] bg-white p-5 shadow-xl shadow-brand/5">
            <div className="flex flex-wrap items-center gap-4">
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/40">
                <span className="absolute inset-0 animate-ping rounded-full bg-brand/30" />
                <Radar size={28} className="relative" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold">Finding Your Captain</h2>
                <span className="mt-1 inline-block rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-bold text-brand">Active</span>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-600">
                  <Timer size={13} /> <b className="font-mono">{text}</b> remaining until request expires
                </p>
              </div>
              <button onClick={() => cancel({ title: 'Cancel this request?', message: 'Nearby captains will stop seeing it. You can book again from the ride options.' }, onCancelled)} disabled={busy}
                className="rounded-full bg-lavender px-5 py-3 text-sm font-semibold hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
                Cancel
              </button>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-lavender">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (left / WINDOW_MS) * 100)}%` }} />
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          {/* Fixed fare */}
          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Icon size={26} /></span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Your ride</p>
                  <p className="text-lg font-extrabold">{vehicleName(ride.vehicleType)}</p>
                  <p className="text-xs text-gray-500">{ride.distanceKm} km</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Fixed fare</p>
                <p className="text-3xl font-extrabold text-brand">Rs. {ride.offeredFare}</p>
                <p className="text-xs text-gray-500">Cash on drop-off</p>
              </div>
            </div>
            <ul className="mt-5 space-y-2 border-t pt-4 text-sm text-gray-600">
              <li className="flex items-start gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-mint-dark" /> The fare is set by the distance, so there is nothing to negotiate.</li>
              <li className="flex items-start gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-mint-dark" /> The first captain to accept is assigned to you automatically.</li>
              <li className="flex items-start gap-2"><BadgeCheck size={16} className="mt-0.5 shrink-0 text-mint-dark" /> You will see her details and live location as soon as she accepts.</li>
            </ul>
          </div>
        </div>

        {/* Map + safety */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
            <MapPicker height={440} className="!rounded-[2rem]" zoomControl={false} onMap={setMap}
              pickup={pickup} dropoff={dropoff}
              pickupLabel={`You (${ride.pickup.address.split(',')[0]})`} dropoffLabel={ride.dropoff.address.split(',')[0]} />
            <MapControls map={map} bottom="bottom-24" onLocate={() => map?.setView([plat, plng], 15)} />
            <div className="absolute inset-x-4 bottom-4 z-[500] flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Navigation size={18} /></span>
              <div className="min-w-0 text-sm">
                <p className="truncate font-bold">{short(ride.pickup.address)} → {short(ride.dropoff.address)}</p>
                <p className="text-xs text-gray-600">
                  Estimated Travel Time: {Math.max(2, Math.round((ride.distanceKm / 30) * 60))} mins ({ride.distanceKm} km)
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-dark"><ShieldCheck size={20} /></span>
              <div>
                <p className="font-extrabold">Voyago Female Safety Shield</p>
                <p className="text-xs text-mint-dark">24/7 Command Center Telemetry</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {SHIELD.map(({ icon: I, title, text: t }) => (
                <div key={title} className="flex items-start gap-3 rounded-xl bg-lavender/60 p-3">
                  <I size={16} className="mt-0.5 shrink-0 text-mint-dark" />
                  <div><p className="text-sm font-semibold">{title}</p><p className="text-xs text-gray-600">{t}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
