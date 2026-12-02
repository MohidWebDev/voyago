import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Car, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import MapPicker from '../components/MapPicker';
import SiteFooter from '../components/SiteFooter';
import { api } from '../api';

const LABEL = {
  accepted: 'is on the way to pick her up',
  arrived: 'has arrived at the pickup point',
  in_progress: 'is on her trip',
  completed: 'has completed her trip safely',
  cancelled: 'ride was cancelled',
  requested: 'is waiting for a captain',
};
const short = (a) => a.split(',').slice(0, 2).join(',');

// Public page opened from the WhatsApp link a passenger shares with family
export default function TrackRide() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = () => api(`/track/${token}`).then(setData).catch((e) => setError(e.message));
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [token]);

  const live = data && ['accepted', 'arrived', 'in_progress'].includes(data.status);

  return (
    <div className="min-h-screen">
      <header className="border-b border-brand/5 bg-white px-4 py-3 sm:px-8"><Logo /></header>
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        {error && <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {!data && !error && <p>Loading…</p>}
        {data && (
          <>
            <div className="rounded-2xl bg-gradient-to-r from-brand to-rose-700 p-5 text-white">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-white/80">
                <ShieldCheck size={14} /> Live trip sharing
              </p>
              <h1 className="mt-1 text-2xl font-extrabold">
                {data.status === 'cancelled' ? `${data.passengerName}'s ${LABEL.cancelled}` : `${data.passengerName} ${LABEL[data.status]}`}
              </h1>
              <p className="mt-1 text-sm text-white/85">{short(data.pickup.address)} → {short(data.dropoff.address)}</p>
            </div>
            {live && data.othersOnBoard > 0 && (
              <p className="rounded-2xl bg-brand-light/60 p-3 text-sm text-brand">
                Shared ride: {data.othersOnBoard} other {data.othersOnBoard === 1 ? 'woman is' : 'women are'} on board with {data.passengerName}. The captain is the same one shown below.
              </p>
            )}
            {live && data.driver && (
              <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand"><Car size={22} /></span>
                <div className="text-sm">
                  <p className="font-bold">Capt. {data.driver.name}</p>
                  <p className="text-gray-600">
                    {[data.driver.vehicle?.model, data.driver.vehicle?.number].filter(Boolean).join(' • ')}
                  </p>
                </div>
              </div>
            )}
            <MapPicker height={420} className="!rounded-2xl" pickup={data.pickup} dropoff={data.dropoff}
              driver={live ? data.driver?.location : null} fitKey={data.status}
              pickupLabel="Pickup" dropoffLabel="Destination" />
            {live && <p className="text-center text-xs text-gray-500">Updates every few seconds.</p>}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
