import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Shield, ShieldCheck } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import BookRide from '../components/BookRide';
import ChooseRide from '../components/ChooseRide';
import ActiveRide from '../components/ActiveRide';
import RideCompleted from '../components/RideCompleted';
import { api } from '../api';

export default function PassengerDashboard() {
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [completed, setCompleted] = useState(null); // finished ride shown on the summary / rating page
  const [draft, setDraft] = useState(null); // route + vehicle chosen on the booking screen
  const [step, setStep] = useState('route'); // 'route' -> 'offer'
  const { state: navState } = useLocation();

  // "Rebook This Trip" from My Rides arrives with the old route prefilled
  useEffect(() => {
    if (navState?.rebook) {
      setDraft(navState.rebook);
      setStep('route');
      window.history.replaceState({}, '');
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    api('/rides/active')
      .then((d) => setRide(d.ride))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = useCallback((r) => {
    if (r.status === 'cancelled') {
      setNotice(
        r.cancelledBy === 'driver' ? 'The captain cancelled the ride. You can request a new one.'
          : r.cancelledBy === 'system' ? 'No captain accepted in time. Try again with a higher offer.'
          : 'Your ride was cancelled.'
      );
      setRide(null);
      setDraft(null);
      setStep('route');
    } else if (r.status === 'completed') {
      setCompleted(r);
      setRide(null);
      setDraft(null);
      setStep('route');
    } else setRide(r);
  }, []);

  // Once a captain is assigned the ride screen takes over the whole page (own status banner)
  const assigned = ride && ride.status !== 'requested';

  return (
    <div className="min-h-screen">
      <AppHeader />

      {completed ? (
        <RideCompleted ride={completed}
          onFinish={(msg) => { setCompleted(null); setDraft(null); setStep('route'); setNotice(msg); }}
          onReturnRide={() => {
            const pt = (p) => ({ address: p.address, lat: p.location.coordinates[1], lng: p.location.coordinates[0] });
            setDraft({ pickup: pt(completed.dropoff), dropoff: pt(completed.pickup), vehicle: completed.vehicleType });
            setStep('route');
            setCompleted(null);
          }} />
      ) : assigned ? (
        <ActiveRide ride={ride} onChange={handleChange} />
      ) : (
        <>
          <div className="bg-lavender/60">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:px-8">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-2 rounded-full bg-mint/70 px-3 py-1 font-semibold text-mint-dark">
                  <ShieldCheck size={14} /> 100% Women-Only Platform • Biometrically Verified Female Captains
                </span>
                <span className="text-gray-600">Active in Lahore, Karachi &amp; Islamabad</span>
              </div>
              <span className="flex items-center gap-1.5 font-semibold text-brand">
                <Shield size={14} /> Safe Guard Punjab &amp; Sindh Police Integrated
              </span>
            </div>
          </div>

          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
            {notice && !ride && (
              <p className="mb-4 rounded-xl bg-mint/40 p-3 text-sm font-medium text-mint-dark">{notice}</p>
            )}
            {loading ? <p>Loading…</p> : ride ? (
              <ActiveRide ride={ride} onChange={handleChange}
                onBack={() => { setRide(null); setStep(draft ? 'offer' : 'route'); }}
                onCancelled={() => { setRide(null); setDraft(null); setStep('route'); setNotice('Your ride was cancelled.'); }} />
            ) : step === 'offer' && draft ? (
              <ChooseRide draft={draft} onBack={() => setStep('route')}
                onCreated={(r) => { setNotice(''); setRide(r); }} />
            ) : (
              <BookRide initial={draft} onContinue={(d) => { setNotice(''); setDraft(d); setStep('offer'); }} />
            )}
          </main>
        </>
      )}

      <SiteFooter />
    </div>
  );
}
