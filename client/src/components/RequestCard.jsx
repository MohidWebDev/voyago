import { useState } from 'react';
import { Banknote, Route as RouteIcon, Users, X } from 'lucide-react';
import { api } from '../api';
import Rating from './Rating';
import { vehicleName } from '../vehicles';

const shortName = (n = '') => {
  const p = n.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0];
};

export default function RequestCard({ ride, onAccepted, onDismiss, onOpen }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mins = Math.max(2, Math.round((ride.distanceKm / 30) * 60));
  const shared = ride.sharedMatch; // set when this passenger can join the trip the captain is already on

  const accept = async () => {
    setError('');
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/accept`, { method: 'POST' });
      onAccepted();
    } catch (e) {
      setError(e.message);
      onAccepted(); // refresh: the request may have just been taken
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`card-hover rounded-[2rem] bg-white p-5 shadow-sm ${shared ? 'ring-2 ring-brand/40' : ''}`}>
      {shared && (
        <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">
          <Users size={13} /> Shared ride: joins your current trip
        </p>
      )}
      <div className="flex cursor-pointer items-center gap-3" onClick={onOpen}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-lg font-extrabold text-brand">
          {(ride.passenger?.name || '?')[0]}
        </span>
        <div>
          <p className="font-extrabold">{shortName(ride.passenger?.name)} <Rating value={ride.passenger?.rating} /></p>
          <p className="text-xs text-gray-500">
            {ride.passengerRides} completed ride{ride.passengerRides === 1 ? '' : 's'} • {ride.pickupDistanceKm} km from you
          </p>
        </div>
        <span className="ml-auto text-xs font-semibold text-brand hover:underline">View details</span>
      </div>

      <div className="mt-4 rounded-2xl bg-lavender/60 p-4 text-sm">
        <p className="flex items-start gap-3">
          <span className="mt-1 h-3 w-3 shrink-0 rounded-full border-2 border-mint-dark" />
          <span><span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">Pickup</span>{ride.pickup.address}</span>
        </p>
        <span className="my-1 ml-1.5 block h-4 border-l-2 border-dotted border-brand/40" />
        <p className="flex items-start gap-3">
          <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-brand" />
          <span><span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">Drop-off</span>{ride.dropoff.address}</span>
        </p>
        <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
          <span className="flex items-center gap-1.5"><RouteIcon size={14} /> {ride.distanceKm} km (~{mins} mins) • {vehicleName(ride.vehicleType)}</span>
          <span className="flex items-center gap-1.5 text-mint-dark"><Banknote size={14} /> Cash on Dropoff</span>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {shared ? (
          <p className="text-sm text-gray-600">
            Her share: <b className="text-2xl text-brand">≈ PKR {shared.estimatedShare}</b>
            <span className="block text-xs text-gray-500">Trip fare PKR {shared.baseFare} split between {shared.riders} riders. You still collect PKR {shared.baseFare} in total.</span>
          </p>
        ) : (
          <p className="text-sm text-gray-600">Fixed Fare: <b className="text-2xl text-brand">PKR {ride.offeredFare}</b></p>
        )}
        <div className="flex items-center gap-2">
          <button disabled={busy} onClick={accept}
            className="rounded-full bg-brand px-8 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
            {busy ? 'Accepting…' : shared ? 'Add to My Trip' : 'Accept Ride'}
          </button>
          <button onClick={onDismiss} aria-label="Dismiss request" className="p-1 text-gray-500 hover:text-red-600"><X size={20} /></button>
        </div>
      </div>
    </div>
  );
}
