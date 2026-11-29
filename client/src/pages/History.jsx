import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Car, ChevronDown, Download, FileText, Gauge, Headset, MapPin, Phone, RotateCcw, Search, Star, Wallet,
} from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import RatePrompt from '../components/RatePrompt';
import { api } from '../api';
import { printReceipt, tripCode } from '../receipt';
import { useAuth } from '../context/AuthContext';

const RANGES = [
  { id: 'all', label: 'All Time (Recent)', days: null },
  { id: '7', label: 'Last 7 days', days: 7 },
  { id: '30', label: 'Last 30 days', days: 30 },
  { id: '365', label: 'Last 12 months', days: 365 },
];

const split = (a) => {
  const parts = a.split(',');
  return [parts[0], parts.slice(1, 3).join(',').trim()];
};

function when(d) {
  const date = new Date(d);
  const time = date.toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(date)) / 86400000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}, ${time}`;
}

const minutes = (r) =>
  r.startedAt && r.completedAt
    ? Math.max(1, Math.round((new Date(r.completedAt) - new Date(r.startedAt)) / 60000))
    : Math.max(2, Math.round((r.distanceKm / 30) * 60));

function Stat({ icon: Icon, tone, value, label }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon size={20} /></span>
      <div><p className="text-xl font-extrabold">{value}</p><p className="text-xs text-gray-500">{label}</p></div>
    </div>
  );
}

function Stars({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={14} className={n <= value ? 'fill-amber-400' : ''} />)}
    </span>
  );
}

export default function History() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isDriver = user.role === 'driver';
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [range, setRange] = useState('all');
  const [rating, setRating] = useState(null); // ride being rated

  const load = () => api('/rides/history').then(setData).catch(() => setData({ rides: [], summary: {} }));
  useEffect(() => { load(); }, []);

  const rides = data?.rides || [];
  const counts = useMemo(() => ({
    all: rides.length,
    completed: rides.filter((r) => r.status === 'completed').length,
    cancelled: rides.filter((r) => r.status === 'cancelled').length,
  }), [rides]);

  const shown = useMemo(() => {
    const days = RANGES.find((r) => r.id === range).days;
    const since = days ? Date.now() - days * 86400000 : 0;
    const needle = q.trim().toLowerCase();
    return rides.filter((r) => {
      if (tab !== 'all' && r.status !== tab) return false;
      if (since && new Date(r.createdAt).getTime() < since) return false;
      if (!needle) return true;
      const other = isDriver ? r.passenger : r.driver;
      return [tripCode(r), r.pickup.address, r.dropoff.address, other?.name, other?.vehicle?.number]
        .some((x) => x && String(x).toLowerCase().includes(needle));
    });
  }, [rides, tab, q, range, isDriver]);

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Trip', 'Date', 'Status', 'Pickup', 'Drop-off', 'Distance (km)', 'Fare (PKR)', 'Tip (PKR)', isDriver ? 'Passenger' : 'Captain']];
    shown.forEach((r) => rows.push([tripCode(r), new Date(r.createdAt).toLocaleString('en-PK'), r.status, r.pickup.address, r.dropoff.address,
      r.distanceKm, r.finalFare ?? '', r.tip ?? '', (isDriver ? r.passenger : r.driver)?.name ?? '']));
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'voyago-trips.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const rebook = (r) => {
    const pt = (p) => ({ address: p.address, lat: p.location.coordinates[1], lng: p.location.coordinates[0] });
    navigate('/passenger', { state: { rebook: { pickup: pt(r.pickup), dropoff: pt(r.dropoff), vehicle: r.vehicleType } } });
  };

  const sum = data?.summary || {};
  const TABS = [['all', 'All Rides'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-brand">Trip Ledger</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">My Rides &amp; Trip History</h1>
          <p className="mt-1 text-sm text-gray-600">
            All your past journeys, receipts and {isDriver ? 'passenger' : 'captain'} ratings in one place.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Car} tone="bg-brand-light text-brand" value={`${sum.trips ?? 0} Trip${sum.trips === 1 ? '' : 's'}`} label="Completed journeys" />
          <Stat icon={Gauge} tone="bg-mint text-mint-dark" value={`${sum.km ?? 0} km`} label="Distance travelled" />
          <Stat icon={Wallet} tone="bg-lavender text-indigo-700" value={`PKR ${(sum.amount ?? 0).toLocaleString()}`} label={isDriver ? 'Earned (cash)' : 'Spent (cash)'} />
          <Stat icon={Star} tone="bg-brand text-white" value={sum.avgGiven ? `${sum.avgGiven.toFixed(2)} ★` : '–'} label={`Average rating you gave`} />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex rounded-full bg-lavender/70 p-1 text-sm">
            {TABS.map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)}
                className={`rounded-full px-4 py-2 font-medium ${tab === id ? 'bg-brand text-white' : 'text-gray-700'}`}>
                {label} ({counts[id]})
              </button>
            ))}
          </div>
          <div className="ml-auto flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
            <label className="flex min-w-[12rem] flex-1 items-center gap-2 rounded-full bg-lavender/70 px-4 py-2.5 text-sm sm:max-w-sm">
              <Search size={16} className="text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search by route, ${isDriver ? 'passenger' : 'driver'}, or Trip ID...`}
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
            </label>
            <span className="relative">
              <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Time range"
                className="appearance-none rounded-full bg-lavender/70 py-2.5 pl-4 pr-9 text-sm outline-none">
                {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </span>
            <button onClick={exportCsv} disabled={!shown.length} aria-label="Download as CSV" title="Download as CSV"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-lavender/70 hover:bg-brand-light disabled:opacity-50"><Download size={16} /></button>
          </div>
        </div>

        {/* Rides */}
        {data === null ? <p>Loading…</p> : shown.length === 0 ? (
          <p className="rounded-[2rem] bg-white p-8 text-center text-gray-500 shadow-sm">
            {rides.length ? 'No rides match your filters.' : 'No rides yet.'}
          </p>
        ) : shown.map((r) => {
          const other = isDriver ? r.passenger : r.driver;
          const done = r.status === 'completed';
          const [pm, ps] = split(r.pickup.address);
          const [dm, ds] = split(r.dropoff.address);
          const v = r.driver?.vehicle || {};
          const who = r.cancelledBy === (isDriver ? 'driver' : 'passenger') ? 'You'
            : r.cancelledBy === 'system' ? null : (isDriver ? 'Passenger' : 'Captain');
          return (
            <div key={r._id} className="rounded-[2rem] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="flex flex-wrap items-center gap-2">
                  <b className="font-mono text-sm text-brand">#{tripCode(r)}</b>
                  <span className="text-gray-600">{when(r.completedAt || r.createdAt)}</span>
                  {v.number && done && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-3 py-1 font-medium">
                      <Car size={12} className="text-brand" /> {v.model || v.type} <span className="font-mono text-gray-500">{v.number}</span>
                    </span>
                  )}
                  {!done && <span className="rounded-full bg-lavender px-3 py-1 font-medium capitalize">{r.vehicleType}</span>}
                </p>
                <span className={`rounded-full px-3 py-1 font-semibold ${done ? 'bg-mint/60 text-mint-dark' : 'bg-lavender text-gray-600'}`}>
                  {done ? '✓ Completed Safely' : who ? `✕ Cancelled by ${who}` : '✕ Request Expired'}
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-[1.1fr_1fr_1fr]">
                {/* Route */}
                <div className="text-sm">
                  <p className="flex gap-3">
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full border-[3px] border-mint-dark" />
                    <span><span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">Pickup Point</span>
                      <b>{pm}</b><span className="block text-xs text-gray-500">{ps}</span></span>
                  </p>
                  <span className="my-1 ml-1.5 block h-4 border-l-2 border-dotted border-brand/40" />
                  <p className="flex gap-3">
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-brand" />
                    <span><span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">Drop-off Point</span>
                      <b>{dm}</b><span className="block text-xs text-gray-500">{ds}</span></span>
                  </p>
                  <p className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full bg-lavender px-3 py-1"><MapPin size={12} className="text-brand" /> {r.distanceKm} km</span>
                    {done && <span className="inline-flex items-center gap-1 rounded-full bg-lavender px-3 py-1">{minutes(r)} mins duration</span>}
                  </p>
                </div>

                {/* Other person */}
                <div className="rounded-2xl bg-lavender/60 p-4 text-sm">
                  {done && other ? (
                    <>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">{isDriver ? 'Your passenger' : 'Your Voyago captain'}</p>
                      <div className="mt-2 flex items-center gap-3">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-lg font-extrabold text-brand">{other.name[0]}</span>
                        <div className="min-w-0">
                          <p className="truncate font-extrabold">{isDriver ? '' : 'Capt. '}{other.name}</p>
                          <p className="text-xs">★ {other.rating ? other.rating.toFixed(2) : 'New'}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-xs text-gray-600">{r.otherTrips} completed trip{r.otherTrips === 1 ? '' : 's'}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Status</p>
                      <p className="mt-2 font-semibold">{who ? `Cancelled by ${who === 'You' ? 'you' : who.toLowerCase()}` : 'No captain accepted in time'}</p>
                      <p className="mt-1 text-xs text-gray-500">{r.distanceKm} km trip, offered PKR {r.offeredFare}</p>
                    </>
                  )}
                </div>

                {/* Fare + feedback */}
                <div className="rounded-2xl bg-lavender/60 p-4 text-sm">
                  {done ? (
                    <>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Total Fare</p>
                      <p className="text-3xl font-extrabold text-brand">PKR {r.finalFare}
                        <span className="ml-1 text-xs font-normal text-gray-500">(Paid in Cash{r.tip ? ` + PKR ${r.tip} tip` : ''})</span></p>
                      <div className="mt-2 text-xs">
                        <p className="text-gray-500">Your Feedback:</p>
                        {r.myRating ? (
                          <>
                            <p className="flex items-center gap-2"><Stars value={r.myRating.stars} /> <b>{r.myRating.stars.toFixed(1)}</b></p>
                            {r.myRating.comment && <p className="mt-1 italic text-gray-600">&quot;{r.myRating.comment}&quot;</p>}
                          </>
                        ) : (
                          <button onClick={() => setRating(r)} className="mt-1 font-semibold text-brand underline">
                            Rate {isDriver ? 'passenger' : 'captain'}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Cancellation Fee</p>
                      <p className="text-3xl font-extrabold">PKR 0</p>
                      <p className="mt-1 text-xs text-mint-dark">No cancellation fee charged.</p>
                      <p className="mt-2 text-xs text-gray-500">Rating given: N/A</p>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {done && (
                  <button onClick={() => printReceipt(isDriver ? { ...r, driver: { name: user.name, vehicle: user.vehicle } } : r, r.tip || 0)}
                    className="flex items-center gap-2 rounded-full bg-lavender px-5 py-2.5 text-sm font-semibold hover:bg-brand-light">
                    <FileText size={15} /> Download Receipt
                  </button>
                )}
                {!isDriver && (
                  <button onClick={() => rebook(r)}
                    className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-dark">
                    <RotateCcw size={15} /> Rebook {done ? 'This Trip' : 'Trip'}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-lavender/60 p-5">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Headset size={22} /></span>
            <div className="text-sm">
              <p className="font-bold">Have an issue with a past trip fare or a lost item?</p>
              <p className="text-xs text-gray-600">Call our women&apos;s safety helpline any time.</p>
            </div>
          </div>
          <a href="tel:1099" className="flex items-center gap-2 rounded-full bg-mint-dark px-5 py-3 text-sm font-bold text-white hover:opacity-90">
            <Phone size={15} /> Helpline 1099
          </a>
        </div>
      </main>

      <SiteFooter />
      {rating && (
        <RatePrompt ride={rating} who={(isDriver ? rating.passenger : rating.driver)?.name || 'them'}
          onClose={(saved) => { setRating(null); if (saved) load(); }} />
      )}
    </div>
  );
}
