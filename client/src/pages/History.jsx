import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import RatePrompt from '../components/RatePrompt';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const fmt = (d) =>
  new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });

export default function History() {
  const { user } = useAuth();
  const [rides, setRides] = useState(null);
  const [rating, setRating] = useState(null); // ride being rated
  const isDriver = user.role === 'driver';

  const load = () => api('/rides/history').then((d) => setRides(d.rides)).catch(() => setRides([]));
  useEffect(() => { load(); }, []);

  return (
    <Layout title="Ride history">
      {rides === null ? <p>Loading…</p> : rides.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-gray-500 shadow">No rides yet.</p>
      ) : (
        <div className="space-y-3">
          {rides.map((r) => {
            const other = isDriver ? r.passenger : r.driver;
            const done = r.status === 'completed';
            return (
              <div key={r._id} className="rounded-xl bg-white p-4 text-sm shadow">
                <div className="flex items-start justify-between">
                  <p className="text-xs text-gray-500">{fmt(r.createdAt)}</p>
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${done ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>
                    {done ? 'Completed' : `Cancelled${r.cancelledBy ? ` by ${r.cancelledBy}` : ''}`}
                  </span>
                </div>
                <p className="mt-2">📍 {r.pickup.address}</p>
                <p>🏁 {r.dropoff.address}</p>
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-gray-600 capitalize">
                    {r.vehicleType} · {r.distanceKm} km{other ? ` · ${other.name}` : ''}
                  </p>
                  <p className="font-bold text-brand">
                    {done ? `Rs ${r.finalFare}` : <span className="text-gray-400 line-through">Rs {r.offeredFare}</span>}
                  </p>
                </div>
                {done && (
                  <div className="mt-2 border-t pt-2">
                    {r.myRating ? (
                      <p className="text-gray-600">
                        You rated: <span className="text-yellow-500">{'★'.repeat(r.myRating.stars)}</span>
                        <span className="text-gray-300">{'★'.repeat(5 - r.myRating.stars)}</span>
                        {r.myRating.comment && <span className="italic"> "{r.myRating.comment}"</span>}
                      </p>
                    ) : (
                      <button onClick={() => setRating(r)} className="font-medium text-brand underline">
                        Rate {other?.name || 'this ride'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {rating && (
        <RatePrompt ride={rating} who={(isDriver ? rating.passenger : rating.driver)?.name || 'them'}
          onClose={(saved) => { setRating(null); if (saved) load(); }} />
      )}
    </Layout>
  );
}
