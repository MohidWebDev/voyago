import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useSocketEvents } from '../context/SocketContext';
import Rating from './Rating';

export default function OffersList({ ride, onAccepted }) {
  const [offers, setOffers] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    api(`/rides/${ride._id}/offers`).then((d) => setOffers(d.offers)).catch(() => {});
  }, [ride._id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 6000); // fallback if a socket event is missed
    return () => clearInterval(t);
  }, [load]);

  useSocketEvents({ 'offer:new': load });

  const accept = async (offer) => {
    setError('');
    setBusyId(offer._id);
    try {
      const d = await api(`/rides/${ride._id}/offers/${offer._id}/accept`, { method: 'POST' });
      onAccepted(d.ride);
    } catch (e) {
      setError(e.message);
      load();
    } finally {
      setBusyId(null);
    }
  };

  const decline = async (offer) => {
    setOffers((list) => list.filter((o) => o._id !== offer._id));
    api(`/rides/${ride._id}/offers/${offer._id}/reject`, { method: 'POST' }).catch(() => {});
  };

  if (!offers.length)
    return <p className="rounded-xl bg-white p-4 text-center text-sm text-gray-500 shadow">No offers yet. Hang tight!</p>;

  return (
    <div className="space-y-2">
      <h2 className="font-semibold">Driver offers ({offers.length})</h2>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {offers.map((o) => {
        const diff = o.price - ride.offeredFare;
        return (
          <div key={o._id} className="rounded-xl bg-white p-4 shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-semibold">{o.driver.name}</p>
                <Rating value={o.driver.rating} count={o.driver.ratingCount} />
                <p className="text-xs capitalize text-gray-500">
                  {o.driver.vehicle?.type} · {o.driver.vehicle?.number}
                  {o.driver.vehicle?.model ? ` · ${o.driver.vehicle.model}` : ''}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-brand">Rs {o.price}</p>
                <p className="text-xs text-gray-500">
                  {diff === 0 ? 'Your price' : diff > 0 ? `+Rs ${diff}` : `-Rs ${-diff}`}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button onClick={() => decline(o)}
                className="rounded-lg border border-gray-300 py-2 text-sm hover:bg-gray-50">Decline</button>
              <button onClick={() => accept(o)} disabled={busyId === o._id}
                className="btn col-span-2 !w-auto">Accept</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
