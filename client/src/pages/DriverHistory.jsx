import { useEffect, useMemo, useState } from 'react';
import {
  Banknote, ChevronDown, Download, FileText, Gauge, Headset, Phone, Search, ShieldCheck, Star, CircleCheck, Route as RouteIcon,
} from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import RatePrompt from '../components/RatePrompt';
import { api } from '../api';
import { printReceipt, tripCode } from '../receipt';
import { useAuth } from '../context/AuthContext';
import { RANGES, Stars, TAG_LABELS, clock, minutes, split, when } from '../historyBits';

function Stat({ label, value, unit, sub, icon: Icon, tone }) {
  return (
    <div className="rounded-[2rem] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <p className="text-xs text-gray-600">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${tone}`}><Icon size={16} /></span>
      </div>
      <p className="mt-3 text-3xl font-extrabold">{value}{unit && <span className="ml-1 text-base font-medium">{unit}</span>}</p>
      <p className="mt-2 text-xs text-mint-dark">{sub}</p>
    </div>
  );
}

export default function DriverHistory() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [range, setRange] = useState('all');
  const [rating, setRating] = useState(null);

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
      return [tripCode(r), r.pickup.address, r.dropoff.address, r.passenger?.name]
        .some((x) => x && String(x).toLowerCase().includes(needle));
    });
  }, [rides, tab, q, range]);

  const exportCsv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['Trip', 'Date', 'Status', 'Pickup', 'Drop-off', 'Distance (km)', 'Fare (PKR)', 'Tip (PKR)', 'Passenger']];
    shown.forEach((r) => rows.push([tripCode(r), new Date(r.createdAt).toLocaleString('en-PK'), r.status, r.pickup.address,
      r.dropoff.address, r.distanceKm, r.finalFare ?? '', r.tip ?? '', r.passenger?.name ?? '']));
    const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'voyago-captain-statement.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const sum = data?.summary || {};
  const v = user.vehicle || {};
  const TABS = [['all', 'All Rides'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-8">
        <p className="text-xs text-gray-600">Captain Portal / <b>Ride History &amp; Ledger</b></p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-brand">Driver Ledger &amp; Earnings Archive</p>
            <h1 className="text-3xl font-extrabold sm:text-4xl">Captain Ride History &amp; Earnings</h1>
            <p className="mt-1 max-w-xl text-sm text-gray-600">
              Complete record of your completed journeys, earned fares and passenger ratings.
            </p>
          </div>
          <button onClick={exportCsv} disabled={!shown.length}
            className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-brand shadow-sm hover:bg-brand-light disabled:opacity-50">
            <Download size={16} /> Export Statement
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Completed Trips" value={sum.trips ?? 0} unit={sum.trips === 1 ? 'Trip' : 'Trips'} sub="Completed journeys" icon={CircleCheck} tone="bg-brand-light text-brand" />
          <Stat label="Total Fares Earned" value={`PKR ${(sum.amount ?? 0).toLocaleString()}`} sub="Net earnings • 0% commission" icon={Banknote} tone="bg-mint text-mint-dark" />
          <Stat label="Captain Rating" value={sum.ratingCount ? sum.rating.toFixed(2) : '–'} unit={sum.ratingCount ? '★' : ''}
            sub={`From ${sum.ratingCount ?? 0} passenger rating${sum.ratingCount === 1 ? '' : 's'}`} icon={Star} tone="bg-brand-light text-brand" />
          <Stat label="Total Distance Driven" value={sum.km ?? 0} unit="km" sub="On completed trips" icon={Gauge} tone="bg-lavender text-indigo-700" />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
          <div className="flex rounded-full bg-lavender/70 p-1 text-sm">
            {TABS.map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)}
                className={`rounded-full px-4 py-2 font-medium ${tab === id ? 'bg-brand text-white' : 'text-gray-700'}`}>
                {label} <span className="text-xs opacity-80">{counts[id]}</span>
              </button>
            ))}
          </div>
          <div className="ml-auto flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
            <label className="flex min-w-[12rem] flex-1 items-center gap-2 rounded-full bg-lavender/70 px-4 py-2.5 text-sm sm:max-w-sm">
              <Search size={16} className="text-gray-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by trip ID, passenger name…"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
            </label>
            <span className="relative">
              <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Time range"
                className="appearance-none rounded-full bg-lavender/70 py-2.5 pl-4 pr-9 text-sm outline-none">
                {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </span>
          </div>
        </div>

        {data === null ? <p>Loading…</p> : shown.length === 0 ? (
          <p className="rounded-[2rem] bg-white p-8 text-center text-gray-500 shadow-sm">
            {rides.length ? 'No rides match your filters.' : 'No rides yet.'}
          </p>
        ) : shown.map((r) => {
          const p = r.passenger;
          const done = r.status === 'completed';
          const [pm, ps] = split(r.pickup.address);
          const [dm, ds] = split(r.dropoff.address);
          const by = r.cancelledBy === 'driver' ? 'You' : r.cancelledBy === 'passenger' ? 'Passenger' : null;
          const waited = Math.max(1, Math.round((new Date(r.updatedAt) - new Date(r.createdAt)) / 60000));
          const payout = (r.finalFare || 0) + (r.tip || 0);
          return (
            <div key={r._id} className="rounded-[2rem] bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="flex flex-wrap items-center gap-2">
                  <b className="font-mono text-lg text-ink">#{tripCode(r)}</b>
                  <span className="text-gray-600">{when(r.completedAt || r.createdAt)}</span>
                  {done && (v.number || v.model) && (
                    <span className="rounded-full bg-lavender px-3 py-1 font-medium">{[v.model, v.number].filter(Boolean).join(' • ')}</span>
                  )}
                </p>
                <span className={`rounded-full px-3 py-1 font-semibold ${done ? 'bg-mint/60 text-mint-dark' : 'bg-lavender text-gray-600'}`}>
                  {done ? `✓ Completed${r.collectedAt ? ' & Paid' : ''}` : `✕ Cancelled${by ? ` by ${by}` : ' (expired)'}`}
                </span>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.1fr_0.8fr]">
                {/* Route */}
                <div className="rounded-2xl bg-lavender/40 p-4 text-sm">
                  <p className="flex gap-3">
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-brand" />
                    <span><span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                      Pickup{done && r.startedAt ? ` • ${clock(r.startedAt)}` : ''}</span>
                      <b>{pm}</b><span className="block text-xs text-gray-500">{ps}</span></span>
                  </p>
                  <span className="my-1 ml-1.5 block h-4 border-l-2 border-dotted border-gray-300" />
                  <p className="flex gap-3">
                    <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-mint-dark" />
                    <span><span className="block text-[10px] font-bold uppercase tracking-wide text-gray-500">
                      {done ? `Dropoff${r.completedAt ? ` • ${clock(r.completedAt)}` : ''}` : 'Intended destination'}</span>
                      <b>{dm}</b><span className="block text-xs text-gray-500">{ds}</span></span>
                  </p>
                  <p className="mt-3 flex flex-wrap gap-3 text-xs text-gray-600">
                    <span className="flex items-center gap-1"><RouteIcon size={13} /> {r.distanceKm} km</span>
                    {done && <span>{minutes(r)} mins duration</span>}
                  </p>
                </div>

                {/* Passenger */}
                <div className="rounded-2xl bg-lavender/40 p-4 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-lg font-extrabold text-brand">{(p?.name || '?')[0]}</span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-extrabold">{p?.name}</p>
                      <p className="text-xs">★ {p?.rating ? p.rating.toFixed(1) : 'New'} <span className="text-gray-500">({r.otherTrips} ride{r.otherTrips === 1 ? '' : 's'} taken)</span></p>
                    </div>
                  </div>
                  {done ? (
                    <>
                      <div className="mt-3 space-y-1 text-xs">
                        <p className="flex items-center justify-between gap-2"><span className="text-gray-500">Passenger Review:</span>
                          {r.ratingReceived ? <Stars value={r.ratingReceived.stars} /> : <span className="text-gray-400">Not rated</span>}</p>
                        {r.ratingReceived?.comment && <p className="italic text-gray-600">&quot;{r.ratingReceived.comment}&quot;</p>}
                        <p className="flex items-center justify-between gap-2"><span className="text-gray-500">Your Feedback:</span>
                          {r.myRating ? <b>{r.myRating.stars.toFixed(1)} ★</b>
                            : <button onClick={() => setRating(r)} className="font-semibold text-brand underline">Rate passenger</button>}</p>
                        {r.myRating?.tags?.length > 0 && (
                          <p className="text-right italic text-gray-600">&quot;{r.myRating.tags.map((t) => TAG_LABELS[t]).join(' & ')}&quot;</p>
                        )}
                      </div>
                      <div className="mt-3 flex items-end justify-between border-t pt-3">
                        <p className="text-xs text-gray-500">Payment Mode<span className="block font-semibold text-ink">{r.collectedAt ? 'Cash Collected' : 'Cash on Dropoff'}</span></p>
                        <p className="text-right text-xs text-gray-500">Net Payout (0% fee)
                          <span className="block text-2xl font-extrabold text-brand">PKR {payout}</span></p>
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-xs text-gray-600">Cancelled after {waited} min{waited === 1 ? '' : 's'}. No cancellation fee for either side.</p>
                  )}
                </div>

                {/* Settlement */}
                <div className="flex flex-col justify-between rounded-2xl bg-lavender/40 p-4 text-sm">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">{done ? 'Settlement Status' : 'Status'}</p>
                    {done ? (
                      <>
                        <p className="mt-1 flex items-center gap-1.5 font-semibold text-mint-dark"><ShieldCheck size={15} /> {r.collectedAt ? 'Account Credited in Cash' : 'Cash due on dropoff'}</p>
                        <p className="mt-1 text-xs text-gray-600">No platform deduction applied. You keep 100% of the fare{r.tip ? ` plus PKR ${r.tip} tip` : ''}.</p>
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-gray-600">This ride was cancelled before the trip started.</p>
                    )}
                  </div>
                  <div className="mt-4 space-y-2">
                    {done && (
                      <button onClick={() => printReceipt({ ...r, driver: { name: user.name, vehicle: user.vehicle } }, r.tip || 0)}
                        className="flex w-full items-center justify-center gap-2 rounded-full bg-brand px-4 py-3 text-sm font-bold text-white hover:bg-brand-dark">
                        <FileText size={15} /> View Trip Waybill
                      </button>
                    )}
                    <a href="tel:1099" className="flex w-full items-center justify-center gap-2 rounded-full bg-lavender px-4 py-3 text-sm font-semibold hover:bg-brand-light">
                      <Headset size={15} /> Help with this Trip
                    </a>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Headset size={22} /></span>
            <div className="text-sm">
              <p className="font-bold">Have an issue with past earnings or fare settlement?</p>
              <p className="text-xs text-gray-600">Call our women captain support line any time.</p>
            </div>
          </div>
          <a href="tel:1099" className="flex items-center gap-2 rounded-full bg-brand-light px-5 py-3 text-sm font-bold text-brand hover:bg-pink-200">
            <Phone size={15} /> Captain Priority: 1099
          </a>
        </div>
      </main>

      <SiteFooter />
      {rating && (
        <RatePrompt ride={rating} who={rating.passenger?.name || 'them'}
          onClose={(saved) => { setRating(null); if (saved) load(); }} />
      )}
    </div>
  );
}
