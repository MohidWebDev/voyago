import { useState } from 'react';
import { api } from '../api';
import Rating from './Rating';

export default function RequestCard({ ride, onSent }) {
  const [counter, setCounter] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const offer = ride.myOffer;
  const pending = offer?.status === 'pending';

  const send = async (price) => {
    setError('');
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/offers`, { method: 'POST', body: { price: Number(price) } });
      setCounter('');
      onSent();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <div className="flex items-start justify-between">
        <div className="text-sm">
          <p className="font-semibold">{ride.passenger?.name} <Rating value={ride.passenger?.rating} /></p>
          <p className="mt-1">📍 {ride.pickup.address}</p>
          <p>🏁 {ride.dropoff.address}</p>
          <p className="mt-1 text-gray-500">
            {ride.distanceKm} km trip · {ride.pickupDistanceKm} km away from you
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Offered</p>
          <p className="text-xl font-bold text-brand">Rs {ride.offeredFare}</p>
        </div>
      </div>

      {pending ? (
        <p className="mt-3 rounded-lg bg-yellow-50 p-2 text-center text-sm text-yellow-800">
          Offer sent: <b>Rs {offer.price}</b>. Waiting for the passenger…
        </p>
      ) : (
        offer?.status === 'rejected' && (
          <p className="mt-3 text-sm text-red-600">Your last offer was declined.</p>
        )
      )}

      <div className="mt-3 flex gap-2">
        <input className="input" type="number" min="50" step="10" placeholder="Counter (Rs)"
          value={counter} onChange={(e) => setCounter(e.target.value)} />
        <button disabled={busy || !counter} onClick={() => send(counter)}
          className="rounded-lg border border-brand px-3 font-medium text-brand hover:bg-green-50 disabled:opacity-50">
          Counter
        </button>
      </div>
      <button className="btn mt-2" disabled={busy || (pending && offer.price === ride.offeredFare)}
        onClick={() => send(ride.offeredFare)}>
        Accept Rs {ride.offeredFare}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
