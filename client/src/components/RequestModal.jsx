import { useEffect, useState } from 'react';
import { Car, ShieldCheck, ThumbsUp, Timer, Wallet, X, Lock } from 'lucide-react';
import { api } from '../api';
import useCountdown from '../hooks/useCountdown';
import MapPicker from './MapPicker';
import Rating from './Rating';
import { vehicleName } from '../vehicles';

const split = (a) => {
  const parts = a.split(',');
  return [parts[0], parts.slice(1, 3).join(',').trim()];
};

// Full request details: the captain accepts the ride at its fixed fare, or declines
export default function RequestModal({ ride, onClose, onAccepted, onDismiss }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const left = useCountdown(ride.expiresAt);
  const secs = Math.ceil(left / 1000);
  const mins = Math.max(2, Math.round((ride.distanceKm / 30) * 60));

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);

  const accept = async () => {
    setError('');
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/accept`, { method: 'POST' });
      onAccepted();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
      onAccepted(); // refresh: the request may have just been taken
    }
  };

  const [pickMain, pickSub] = split(ride.pickup.address);
  const [dropMain, dropSub] = split(ride.dropoff.address);
  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;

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
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-brand" /> Incoming Request • Review &amp; Accept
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

            {/* Accept at the fixed fare (or join the current trip and split it) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-light/50 p-5">
              {ride.sharedMatch ? (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Shared ride: her share</p>
                  <p className="text-4xl font-extrabold text-brand">≈ Rs. {ride.sharedMatch.estimatedShare}</p>
                  <p className="text-xs text-gray-500">
                    Trip fare Rs. {ride.sharedMatch.baseFare} split between {ride.sharedMatch.riders} riders. You still collect Rs. {ride.sharedMatch.baseFare} in total.
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-gray-600">Fixed Fare ({vehicleName(ride.vehicleType)})</p>
                  <p className="text-4xl font-extrabold text-brand">Rs. {ride.offeredFare}</p>
                  <p className="text-xs text-gray-500">Set by distance. No negotiation.</p>
                </div>
              )}
              <button onClick={accept} disabled={busy}
                className="flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-60">
                <ThumbsUp size={18} /> {busy ? 'Accepting…' : ride.sharedMatch ? 'Add to My Trip' : 'Accept Ride'}
              </button>
            </div>

            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <button onClick={() => { onDismiss(); onClose(); }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-lavender py-3.5 font-semibold hover:bg-red-50 hover:text-red-600">
              <X size={16} /> Decline
            </button>

            <p className="flex items-center gap-2 text-xs text-gray-600">
              <Lock size={14} className="text-mint-dark" /> 100% of the fare goes directly to you in cash. No hidden fee.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
