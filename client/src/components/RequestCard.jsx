import { useState } from 'react';
import { Banknote, Route as RouteIcon, X } from 'lucide-react';
import { api } from '../api';
import Rating from './Rating';

const shortName = (n = '') => {
  const p = n.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0];
};

export default function RequestCard({ ride, onSent, onDismiss, onOpen }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const offer = ride.myOffer;
  const pending = offer?.status === 'pending';
  const counter = Math.round((ride.offeredFare * 1.1) / 10) * 10; // about 10% above the passenger's offer
  const mins = Math.max(2, Math.round((ride.distanceKm / 30) * 60));

  const send = async (price) => {
    setError('');
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/offers`, { method: 'POST', body: { price } });
      onSent();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card-hover rounded-[2rem] bg-white p-5 shadow-sm">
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
          <span className="flex items-center gap-1.5"><RouteIcon size={14} /> {ride.distanceKm} km (~{mins} mins)</span>
          <span className="flex items-center gap-1.5 text-mint-dark"><Banknote size={14} /> Cash on Dropoff</span>
        </div>
      </div>

      {pending && (
        <p className="mt-3 rounded-lg bg-amber-50 p-2 text-center text-sm text-amber-800">
          Offer sent: <b>PKR {offer.price}</b>. Waiting for the passenger…
        </p>
      )}
      {offer?.status === 'rejected' && <p className="mt-3 text-sm text-red-600">Your last offer was declined.</p>}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Offered Fare: <b className="text-2xl text-brand">PKR {ride.offeredFare}</b></p>
        <div className="flex items-center gap-2">
          <button disabled={busy || (pending && offer.price === counter)} onClick={() => send(counter)}
            className="rounded-full bg-lavender px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand-light disabled:opacity-50">
            Counter (Rs. {counter})
          </button>
          <button disabled={busy || (pending && offer.price === ride.offeredFare)} onClick={() => send(ride.offeredFare)}
            className="rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
            Accept
          </button>
          <button onClick={onDismiss} aria-label="Dismiss request" className="p-1 text-gray-500 hover:text-red-600"><X size={20} /></button>
        </div>
      </div>
    </div>
  );
}
