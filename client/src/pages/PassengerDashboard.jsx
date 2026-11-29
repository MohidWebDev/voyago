import { useCallback, useEffect, useState } from 'react';
import Layout from '../components/Layout';
import RequestRide from '../components/RequestRide';
import ActiveRide from '../components/ActiveRide';
import RatePrompt from '../components/RatePrompt';
import { api } from '../api';

export default function PassengerDashboard() {
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [toRate, setToRate] = useState(null);

  useEffect(() => {
    api('/rides/active')
      .then((d) => setRide(d.ride))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = useCallback((r) => {
    if (r.status === 'cancelled') {
      setNotice(r.cancelledBy === 'driver' ? 'The driver cancelled the ride. You can request a new one.' : 'Your ride was cancelled.');
      setRide(null);
    }
    else if (r.status === 'completed') {
      setToRate(r); setNotice(`Ride completed. Please pay Rs ${r.finalFare} in cash. Thanks for riding with Voyago!`); setRide(null); }
    else setRide(r);
  }, []);

  return (
    <Layout title={ride ? 'Your ride' : 'Book a ride'}>
      {notice && !ride && (
        <p className="mb-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>
      )}
      {loading ? <p>Loading…</p> : ride
        ? <ActiveRide ride={ride} onChange={handleChange} />
        : <RequestRide onCreated={(r) => { setNotice(''); setRide(r); }} />}
      {toRate && (
        <RatePrompt ride={toRate} who={toRate.driver?.name || 'your driver'}
          onClose={() => setToRate(null)} />
      )}
    </Layout>
  );
}
