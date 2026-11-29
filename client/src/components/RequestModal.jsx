import { useEffect, useState } from 'react';
import { Car, Minus, Plus, Send, ShieldCheck, ThumbsUp, Timer, Wallet, X, Lock } from 'lucide-react';
import { api } from '../api';
import useCountdown from '../hooks/useCountdown';
import MapPicker from './MapPicker';
import Rating from './Rating';

const DELTAS = [30, 50, 70, 100];
const split = (a) => {
  const parts = a.split(',');
  return [parts[0], parts.slice(1, 3).join(',').trim()];
};

// Full request details with accept-at-offered-fare or a counter-offer
export default function RequestModal({ ride, onClose, onSent, onDismiss }) {
  const recommended = Math.round((ride.offeredFare * 1.1) / 10) * 10;
  const [counter, setCounter] = useState(recommended);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = useCountdown(ride.expiresAt);
  const secs = Math.ceil(left / 1000);
  const offer = ride.myOffer;
  const mins = Math.max(2, Math.round((ride.distanceKm / 30) * 60));

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const send = async (price) => {
    setError('');
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/offers`, { method: 'POST', body: { price } });
      onSent();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  const [pickMain, pickSub] = split(ride.pickup.address);
  const [dropMain, dropSub] = split(ride.dropoff.address);
  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const set = (n) => setCounter(Math.max(50, Math.round(n)));

  return (
    <div className="fixed inset-0 z-[1500] animate-fade-in overflow-y-auto bg-page">
      <div className="pointer-events-none fixed inset-0 opacity-40 blur-[2px]">
        <MapPicker height="100%" zoomControl={false} className="!rounded-none"
          pickup={{ lat: plat, lng: plng }} dropoff={{ lat: dlat, lng: dlng }} />
      </div>

      <div className="relative mx-auto flex max-w-3xl flex-col px-4 pb-10 pt-4">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand" /> Incoming Request • Review &amp; Bid
          </span>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow">
              <Timer size={16} /> {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} <span className="font-normal text-gray-600">left</span>
            </span>
            <button onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow hover:bg-brand-light">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Card */}
        <div className="mt-6 animate-modal-in overflow-hidden rounded-[2rem] bg-white shadow-2xl">
          <div className="h-1.5 bg-gradient-to-r from-brand to-mint-dark" />
          <div className="space-y-5 p-5 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-extrabold"><Car size={22} className="text-brand" /> Passenger Ride Request</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold text-mint-dark">
                <ShieldCheck size={13} /> Women-Only Transit
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-lavender/60 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-light text-xl font-extrabold text-brand">{(ride.passenger?.name || '?')[0]}</span>
                <div>
                  <p className="text-lg font-extrabold">{ride.passenger?.name}</p>
                  <p className="text-sm"><Rating value={ride.passenger?.rating} />
                    <span className="text-gray-500"> • {ride.passengerRides} completed ride{ride.passengerRides === 1 ? '' : 's'}</span></p>
                </div>
              </div>
              <div className="text-right text-xs text-gray-500">
                Payment Method
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink"><Wallet size={14} /> Cash on Dropoff</p>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex gap-3">
                <span className="mt-1 h-4 w-4 shrink-0 rounded-full border-4 border-mint-dark" />
                <div><p className="text-[11px] font-bold uppercase tracking-wide text-mint-dark">Pickup Point</p>
                  <p className="text-lg font-bold">{pickMain}</p><p className="text-gray-600">{pickSub}</p></div>
              </div>
              <div className="flex gap-3">
                <span className="mt-1 h-4 w-4 shrink-0 rounded-full bg-brand" />
                <div><p className="text-[11px] font-bold uppercase tracking-wide text-brand">Destination</p>
                  <p className="text-lg font-bold">{dropMain}</p><p className="text-gray-600">{dropSub}</p></div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl bg-lavender/60 p-3 text-center text-sm">
              <div><p className="text-xs text-gray-500">Trip Distance</p><p className="font-extrabold">{ride.distanceKm} km</p></div>
              <div><p className="text-xs text-gray-500">Est. Travel Time</p><p className="font-extrabold">~{mins} mins</p></div>
              <div><p className="text-xs text-gray-500">Pickup Distance</p><p className="font-extrabold text-brand">{ride.pickupDistanceKm} km</p></div>
            </div>

            {offer?.status === 'pending' && (
              <p className="rounded-lg bg-amber-50 p-2 text-center text-sm text-amber-800">
                Your offer of <b>PKR {offer.price}</b> is waiting for the passenger. You can send a new one below.
              </p>
            )}

            {/* Accept at offered fare */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-light/50 p-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Passenger&apos;s Offered Fare</p>
                <p className="text-4xl font-extrabold text-brand">Rs. {ride.offeredFare}</p>
              </div>
              <button onClick={() => send(ride.offeredFare)} disabled={busy}
                className="flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-60">
                <ThumbsUp size={18} /> Accept at Rs. {ride.offeredFare}
              </button>
            </div>

            {/* Counter */}
            <div className="rounded-2xl bg-lavender/60 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-extrabold">Or Propose Counter-Offer</p>
                <span className="rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold text-mint-dark">Recommended: Rs. {recommended}</span>
              </div>
              <div className="mt-4 flex items-center justify-center gap-4">
                <button onClick={() => set(counter - 10)} aria-label="Decrease counter"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow hover:bg-brand-light"><Minus size={18} /></button>
                <div className="text-center">
                  <div className="flex items-baseline justify-center gap-2">
                    <span className="text-2xl font-semibold">Rs.</span>
                    <input type="number" min="50" step="10" value={counter} aria-label="Counter fare"
                      onChange={(e) => setCounter(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-28 bg-transparent text-center text-5xl font-extrabold outline-none" />
                  </div>
                  <p className="text-xs text-gray-500">Your counter fare to passenger</p>
                </div>
                <button onClick={() => set(Number(counter) + 10)} aria-label="Increase counter"
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow hover:bg-brand-light"><Plus size={18} /></button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DELTAS.map((d) => {
                  const v = ride.offeredFare + d;
                  return (
                    <button key={d} onClick={() => set(v)}
                      className={`rounded-full px-3 py-2 text-sm font-semibold ${Number(counter) === v ? 'bg-brand text-white' : 'bg-white hover:bg-brand-light'}`}>
                      +Rs. {d} <span className="font-normal opacity-70">({v})</span>
                    </button>
                  );
                })}
              </div>

              {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

              <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
                <button onClick={() => send(Number(counter))} disabled={busy || Number(counter) < 50}
                  className="flex items-center justify-center gap-2 rounded-full bg-brand-dark py-3.5 font-bold text-white hover:bg-brand disabled:opacity-60">
                  <Send size={17} /> Send Counter Offer
                </button>
                <button onClick={() => { onDismiss(); onClose(); }}
                  className="flex items-center gap-2 rounded-full bg-white px-5 py-3.5 font-semibold hover:bg-red-50 hover:text-red-600">
                  <X size={16} /> Decline
                </button>
              </div>
            </div>

            <p className="flex items-center gap-2 text-xs text-gray-600">
              <Lock size={14} className="text-mint-dark" /> 100% of the fare goes directly to you in cash. No hidden fee.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
