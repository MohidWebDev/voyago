import { useCallback, useEffect, useRef, useState } from 'react';
import Layout from '../components/Layout';
import RequestCard from '../components/RequestCard';
import RatePrompt from '../components/RatePrompt';
import EarningsCard from '../components/EarningsCard';
import DriverRide from '../components/DriverRide';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket, useSocketEvents } from '../context/SocketContext';

const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation is not supported'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => reject(new Error('Allow location access to go online')),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

export default function DriverDashboard() {
  const { user } = useAuth();
  const socket = useSocket();
  const [online, setOnline] = useState(false);
  const [requests, setRequests] = useState([]);
  const [activeRide, setActiveRide] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [myPos, setMyPos] = useState(null);
  const [notice, setNotice] = useState('');
  const [toRate, setToRate] = useState(null);
  const [earningsKey, setEarningsKey] = useState(0);
  const [ready, setReady] = useState(false);
  const lastSent = useRef(0);

  const loadRequests = useCallback(() => {
    api('/drivers/requests').then((d) => setRequests(d.requests)).catch(() => {});
  }, []);

  const loadActive = useCallback(() => {
    return api('/drivers/active-ride').then((d) => setActiveRide(d.ride)).catch(() => {});
  }, []);

  // Initial state
  useEffect(() => {
    Promise.all([api('/drivers/me'), loadActive()])
      .then(([me]) => setOnline(me.isOnline))
      .finally(() => setReady(true));
  }, [loadActive]);

  // Poll as a fallback while online
  useEffect(() => {
    if (!online) return;
    loadRequests();
    const t = setInterval(() => { loadRequests(); loadActive(); }, 10000);
    return () => clearInterval(t);
  }, [online, loadRequests, loadActive]);

  // Share GPS position while online
  useEffect(() => {
    if (!online || !socket || !navigator.geolocation) return;
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setMyPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        if (Date.now() - lastSent.current < 5000) return;
        lastSent.current = Date.now();
        socket.emit('driver:location', { lat: p.coords.latitude, lng: p.coords.longitude });
      },
      () => {},
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [online, socket]);

  useSocketEvents({
    'ride:new': loadRequests,
    'ride:removed': loadRequests,
    'offer:rejected': loadRequests,
    'ride:accepted': () => { loadActive(); loadRequests(); },
    'ride:cancelled': () => {
      loadActive().then(() => setNotice('The passenger cancelled the ride.'));
      loadRequests();
    },
  });

  const toggle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (!online) {
        const pos = await getPosition();
        await api('/drivers/status', { method: 'PATCH', body: { online: true, ...pos } });
        setOnline(true);
      } else {
        await api('/drivers/status', { method: 'PATCH', body: { online: false } });
        setOnline(false);
        setRequests([]);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRideChange = (r) => {
    if (r.status === 'completed') {
      setToRate(r);
      setEarningsKey((k) => k + 1);
      setNotice(`Ride completed. Collect Rs ${r.finalFare} in cash. Nice work!`);
    }
    else if (r.status === 'cancelled') setNotice('Ride cancelled.');
    else { setActiveRide(r); return; }
    setActiveRide(null);
    loadRequests();
  };

  const v = user.vehicle || {};
  const ride = activeRide;

  return (
    <Layout title="Driver Dashboard">
      <EarningsCard refreshKey={earningsKey} />

      <div className="mb-4 flex items-center justify-between rounded-xl bg-white p-4 shadow">
        <div>
          <p className="font-semibold">{online ? '🟢 You are online' : '⚪ You are offline'}</p>
          <p className="text-xs capitalize text-gray-500">{v.type} · {v.number}</p>
        </div>
        <button onClick={toggle} disabled={busy || !ready}
          className={`rounded-lg px-4 py-2 font-semibold text-white disabled:opacity-60 ${online ? 'bg-red-500' : 'bg-brand'}`}>
          {online ? 'Go offline' : 'Go online'}
        </button>
      </div>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {notice && !ride && (
        <p className="mb-3 rounded-lg bg-green-50 p-3 text-sm text-green-800">{notice}</p>
      )}

      {ride ? (
        <DriverRide ride={ride} myPos={myPos} onChange={handleRideChange} />
      ) : !online ? (
        <p className="rounded-xl bg-white p-6 text-center text-gray-500 shadow">
          Go online to start receiving ride requests near you.
        </p>
      ) : requests.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-gray-500 shadow">
          Waiting for ride requests nearby…
        </p>
      ) : (
        <div className="space-y-3">
          <h2 className="font-semibold">Nearby requests ({requests.length})</h2>
          {requests.map((r) => <RequestCard key={r._id} ride={r} onSent={loadRequests} />)}
        </div>
      )}
      {toRate && (
        <RatePrompt ride={toRate} who={toRate.passenger?.name || 'your passenger'}
          onClose={() => setToRate(null)} />
      )}
    </Layout>
  );
}
