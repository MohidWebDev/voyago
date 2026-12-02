import { useCallback, useEffect, useRef, useState } from 'react';
import { Banknote, CalendarDays, CircleCheck, Navigation, Power, ShieldCheck, Trophy } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import RequestCard from '../components/RequestCard';
import RequestModal from '../components/RequestModal';
import SharedRequests from '../components/SharedRequests';
import DriverRide from '../components/DriverRide';
import DriverTrip from '../components/DriverTrip';
import DriverRideCompleted from '../components/DriverRideCompleted';
import MapPicker from '../components/MapPicker';
import Rating from '../components/Rating';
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

const rs = (n) => `PKR ${Number(n || 0).toLocaleString()}`;

function Stat({ label, value, sub, icon: Icon, tone }) {
  return (
    <div className="card-hover rounded-[2rem] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <p className="text-sm text-gray-600">{label}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-full ${tone}`}><Icon size={18} /></span>
      </div>
      <p className="mt-3 text-3xl font-extrabold">{value}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500"><CircleCheck size={13} className="text-mint-dark" /> {sub}</p>
    </div>
  );
}

export default function DriverDashboard() {
  const { user } = useAuth();
  const socket = useSocket();
  const [online, setOnline] = useState(false);
  const [requests, setRequests] = useState([]);
  const [dismissed, setDismissed] = useState([]);
  const [openId, setOpenId] = useState(null); // request shown in the detail view
  const [activeRide, setActiveRide] = useState(null); // a single-passenger ride
  const [tripData, setTripData] = useState(null); // { trip, rides } when she is carrying several passengers
  const [earnings, setEarnings] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [myPos, setMyPos] = useState(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 9000);
    return () => clearTimeout(t);
  }, [notice]);
  const [completed, setCompleted] = useState(null); // finished ride on the payment / rating page
  const lastSent = useRef(0);

  const loadRequests = useCallback(() => {
    api('/drivers/requests').then((d) => setRequests(d.requests)).catch(() => {});
  }, []);
  // One request gives the current trip with every passenger. A single active passenger keeps the
  // original ride screen; anything more (or riders still to settle up) uses the trip screen.
  const loadActive = useCallback(() => api('/drivers/trip').then((d) => {
    const rides = d.rides || [];
    if (!rides.length) { setActiveRide(null); setTripData(null); }
    else if (rides.length === 1 && ['accepted', 'arrived', 'in_progress'].includes(rides[0].status)) { setActiveRide(rides[0]); setTripData(null); }
    else { setActiveRide(null); setTripData(d); }
  }).catch(() => {}), []);
  const loadEarnings = useCallback(() => api('/drivers/earnings').then(setEarnings).catch(() => {}), []);

  useEffect(() => {
    Promise.all([api('/drivers/me'), loadActive(), loadEarnings()])
      .then(([me]) => {
        setOnline(me.isOnline);
        if (me.location) setMyPos({ lat: me.location[1], lng: me.location[0] });
      })
      .finally(() => setReady(true));
  }, [loadActive, loadEarnings]);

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
        setMyPos({ lat: p.coords.latitude, lng: p.coords.longitude, speed: p.coords.speed });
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
        setMyPos(pos);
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
      setCompleted({ ...r, passengerRides: activeRide?.passengerRides });
      loadEarnings();
    } else if (r.status === 'cancelled') setNotice('Ride cancelled.');
    else { setActiveRide((prev) => ({ ...r, passengerRides: prev?.passengerRides })); return; }
    setActiveRide(null);
    loadRequests();
  };

  // If the open request is taken, cancelled or expired, close the detail view
  useEffect(() => {
    if (openId && ready && !requests.some((r) => r._id === openId)) {
      setOpenId(null);
      setNotice('That request is no longer available.');
    }
  }, [requests, openId, ready]);

  const v = user.vehicle || {};
  const visible = requests.filter((r) => !dismissed.includes(r._id));
  const opened = requests.find((r) => r._id === openId);
  const avg = earnings?.week.rides ? Math.round(earnings.week.amount / earnings.week.rides) : 0;

  return (
    <div className="min-h-screen">
      <AppHeader />

      {completed ? (
        <DriverRideCompleted ride={completed} earnings={earnings}
          onFinish={(msg) => { setCompleted(null); setNotice(msg); loadRequests(); }} />
      ) : activeRide || tripData ? (
        <>
          {notice && (
            <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-8">
              <p className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900">
                {notice}
                <button onClick={() => setNotice('')} aria-label="Dismiss" className="shrink-0 text-amber-700 hover:text-amber-900">✕</button>
              </p>
            </div>
          )}
          <SharedRequests requests={visible.filter((r) => r.sharedMatch)}
            onAccepted={() => { loadActive(); loadRequests(); }}
            onOpen={setOpenId} onDismiss={(id) => setDismissed((d) => [...d, id])} />
          {tripData ? (
            <DriverTrip trip={tripData.trip} rides={tripData.rides} myPos={myPos}
              onChange={async (finished) => {
                await Promise.all([loadActive(), loadEarnings()]);
                if (finished) { setNotice('Trip finished. Nice work!'); loadRequests(); }
              }} />
          ) : (
            <DriverRide ride={activeRide} myPos={myPos} onChange={handleRideChange} />
          )}
        </>
      ) : (
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
        {/* Profile + online toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-light text-2xl font-extrabold text-brand">
              {user.name[0]}
              <span className={`absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-white ${online ? 'bg-mint-dark' : 'bg-gray-400'}`} />
            </span>
            <div>
              <p className="text-xl font-extrabold">Capt. {user.name}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-gray-600">
                <Rating value={user.rating} />
                {earnings && <span>• {earnings.total.rides} trip{earnings.total.rides === 1 ? '' : 's'} completed</span>}
                <span className="capitalize">• {[v.model || v.type, v.number && `(${v.number})`].filter(Boolean).join(' ')}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={toggle} disabled={busy || !ready} aria-pressed={online}
              className="flex items-center gap-3 rounded-full bg-lavender/70 py-2 pl-5 pr-2 disabled:opacity-60">
              <span className="text-right text-[11px] font-bold uppercase leading-tight tracking-wide text-gray-600">
                {online ? 'Online & searching' : 'Offline'}
              </span>
              <span className={`flex h-10 w-16 items-center rounded-full p-1 transition ${online ? 'justify-end bg-mint-dark' : 'justify-start bg-gray-300'}`}>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-mint-dark shadow"><Power size={15} /></span>
              </span>
            </button>
          </div>
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && !activeRide && !tripData && <p className="rounded-xl bg-mint/40 p-3 text-sm font-medium text-mint-dark">{notice}</p>}

        {/* Earnings */}
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Today's Earnings" value={rs(earnings?.today.amount)} icon={Banknote} tone="bg-brand-light text-brand"
            sub={`${earnings?.today.rides ?? 0} Trip${earnings?.today.rides === 1 ? '' : 's'} Done`} />
          <Stat label="Past 7 Days" value={rs(earnings?.week.amount)} icon={CalendarDays} tone="bg-mint text-mint-dark"
            sub={`${earnings?.week.rides ?? 0} Trips Completed${avg ? ` • Avg. PKR ${avg}` : ''}`} />
          <Stat label="Total Milestone" value={rs(earnings?.total.amount)} icon={Trophy} tone="bg-lavender text-indigo-700"
            sub={`${earnings?.total.rides ?? 0} Trips Completed`} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            {/* Requests */}
            <div className="min-w-0 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xl font-extrabold">
                  <Navigation size={20} className="text-brand" /> Nearby Passenger Requests
                </h2>
                {online && <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">{visible.length} Live Request{visible.length === 1 ? '' : 's'}</span>}
              </div>
              {!online ? (
                <p className="rounded-[2rem] bg-white p-8 text-center text-gray-500 shadow-sm">
                  You&apos;re offline. Switch on <b>Online</b> to start receiving passenger requests near you.
                </p>
              ) : visible.length === 0 ? (
                <p className="rounded-[2rem] bg-white p-8 text-center text-gray-500 shadow-sm">Waiting for ride requests nearby…</p>
              ) : (
                visible.map((r) => (
                  <RequestCard key={r._id} ride={r} onAccepted={() => { loadActive(); loadRequests(); }} onOpen={() => setOpenId(r._id)}
                    onDismiss={() => setDismissed((d) => [...d, r._id])} />
                ))
              )}
            </div>

            {/* Map + safety */}
            <div className="min-w-0 space-y-4">
              <div className="rounded-[2rem] bg-white p-5 shadow-sm">
                <p className="mb-3 flex items-center justify-between font-extrabold">
                  Live Request Map <span className="text-xs font-normal text-gray-500">Pickups near you</span>
                </p>
                <MapPicker height={300} className="!rounded-xl" driver={myPos ? { ...myPos, label: 'You' } : null}
                  captains={visible.map((r) => ({
                    lat: r.pickup.location.coordinates[1], lng: r.pickup.location.coordinates[0],
                    label: (r.passenger?.name || '').split(' ')[0],
                  }))} fitKey={visible.length} />
              </div>

              <div className="rounded-[2rem] bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-dark"><ShieldCheck size={20} /></span>
                  <div>
                    <p className="text-lg font-extrabold">Captain SafeGuard™</p>
                    <p className="text-xs text-gray-500">Women Safety Protocols Active</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-3 text-sm text-gray-700">
                  <li className="flex gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-mint-dark" />
                    <span><b>Strictly Women-Only:</b> You will only ever be matched with biometrically verified female passengers.</span></li>
                  <li className="flex gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-mint-dark" />
                    <span><b>Real-Time Route Escort:</b> Punjab Safe City &amp; Voyago Command Center monitor route deviations automatically.</span></li>
                  <li className="flex gap-2"><CircleCheck size={16} className="mt-0.5 shrink-0 text-mint-dark" />
                    <span><b>Panic Button:</b> One-tap silently dispatches emergency police units directly to your vehicle coordinate.</span></li>
                </ul>
              </div>
            </div>
        </div>
      </main>
      )}

      <SiteFooter />
      {opened && (
        <RequestModal ride={opened} onClose={() => setOpenId(null)} onAccepted={() => { loadActive(); loadRequests(); }}
          onDismiss={() => setDismissed((d) => [...d, opened._id])} />
      )}
    </div>
  );
}
