import { useState } from 'react';
import { ArrowRight, Banknote, Check, CheckCircle2, FileText, Headset, Star, TrendingUp } from 'lucide-react';
import { api } from '../api';
import { printReceipt, tripCode } from '../receipt';
import Rating from './Rating';
import { useAuth } from '../context/AuthContext';

const short = (a) => a.split(',').slice(0, 2).join(',');
const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Outstanding Passenger!'];
const TAGS = [
  { id: 'punctual', label: 'Punctual at Pickup' },
  { id: 'respectful', label: 'Polite & Respectful' },
  { id: 'location', label: 'Accurate Location' },
  { id: 'payment', label: 'Prompt Payment' },
];
const rs = (n) => `PKR ${Number(n || 0).toLocaleString()}`;

export default function DriverRideCompleted({ ride, earnings, onFinish }) {
  const { user } = useAuth();
  const p = ride.passenger || {};
  const firstName = (p.name || 'passenger').split(' ')[0];
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [note, setNote] = useState('');
  const [collected, setCollected] = useState(!!ride.collectedAt);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const mins = Math.max(2, Math.round((ride.distanceKm / 30) * 60));

  const confirmCollected = async () => {
    setError('');
    setBusy('cash');
    try { await api(`/rides/${ride._id}/collected`, { method: 'POST' }); setCollected(true); }
    catch (e) { setError(e.message); }
    finally { setBusy(''); }
  };

  const submit = async () => {
    setError('');
    setBusy('rate');
    try {
      await api(`/rides/${ride._id}/rate`, { method: 'POST', body: { stars, comment: note, tags } });
      onFinish('Thanks for rating! You are ready for your next ride.');
    } catch (e) { setError(e.message); setBusy(''); }
  };

  const toggle = (id) => setTags((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      {/* Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark"><CheckCircle2 size={30} /></span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-mint/60 px-3 py-1 font-bold text-mint-dark">✓ Ride Completed Safely</span>
              <span className="font-mono font-bold text-brand">#{tripCode(ride)}</span>
            </p>
            <p className="mt-1 font-bold">{short(ride.pickup.address)} <span className="text-brand">→</span> {short(ride.dropoff.address)}</p>
            <p className="text-xs text-gray-500">{ride.distanceKm} km • {mins} mins</p>
          </div>
        </div>
        <button onClick={() => printReceipt({ ...ride, driver: { name: user.name, vehicle: user.vehicle } })}
          className="flex items-center gap-2 rounded-full bg-lavender px-5 py-3 text-sm font-semibold text-brand hover:bg-brand-light">
          <FileText size={16} /> Trip Summary &amp; Digital Waybill
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Payment collection */}
          <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
            <p className="text-xs font-semibold tracking-wide text-gray-500">FARE SETTLEMENT</p>
            <h2 className="text-2xl font-extrabold">Payment Collection</h2>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-5 rounded-[2rem] bg-lavender/70 p-6">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold text-mint-dark">
                  <Banknote size={14} /> Collect Cash on Dropoff
                </span>
                <p className="mt-3 text-brand"><span className="font-bold">PKR</span> <span className="text-6xl font-extrabold">{ride.finalFare}</span></p>
                <p className="mt-2 max-w-sm text-sm text-gray-700">
                  Please collect exact cash of <b>PKR {ride.finalFare}</b> from passenger {p.name} before concluding the trip.
                </p>
              </div>
              <div className="w-full sm:w-auto">
                <button onClick={confirmCollected} disabled={collected || busy === 'cash'}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-mint-dark px-8 py-4 font-bold text-white shadow-lg hover:opacity-90 disabled:opacity-90">
                  <Check size={18} /> {busy === 'cash' ? 'Confirming…' : 'Cash Collected & Confirmed'}
                </button>
                {!collected && <p className="mt-2 text-center text-xs text-gray-500">Tap once you have received the cash.</p>}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <h3 className="text-xl font-extrabold">Earnings Breakdown</h3>
              <span className="rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold text-mint-dark">100% yours</span>
            </div>
            <div className="mt-3 space-y-3 text-sm text-gray-700">
              <p className="flex justify-between"><span>Agreed fare</span><span>PKR {ride.finalFare}</span></p>
              <p className="flex justify-between"><span>Distance</span><span>{ride.distanceKm} km</span></p>
              <p className="flex justify-between rounded-xl bg-mint/40 px-3 py-2 font-medium text-mint-dark">
                <span>Voyago Platform Commission</span><span>PKR 0.00</span>
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-lavender/70 p-5">
              <div><p className="text-xl font-extrabold">Captain Net Payout</p><p className="text-xs text-gray-500">Paid to you in cash</p></div>
              <p className="text-3xl font-extrabold text-brand">PKR {ride.finalFare}</p>
            </div>
          </div>

          {/* Today */}
          <div className="flex items-center gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><TrendingUp size={24} /></span>
            <div>
              <p className="text-xl font-extrabold">
                Today&apos;s Total: {earnings ? rs(earnings.today.amount) : '–'}{' '}
                {earnings && <span className="rounded-full bg-lavender px-2 py-0.5 align-middle text-xs font-semibold">
                  {earnings.today.rides} Trip{earnings.today.rides === 1 ? '' : 's'}</span>}
              </p>
              <p className="text-sm text-gray-600">Great work today. Your next request is just a tap away.</p>
            </div>
          </div>
        </div>

        {/* Rating */}
        <div className="min-w-0 space-y-4">
          <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
            <p className="text-xs font-semibold tracking-wide text-gray-500">CAPTAIN FEEDBACK</p>
            <h2 className="text-2xl font-extrabold">Rate Passenger {firstName}</h2>

            <div className="mt-4 flex items-center gap-4 rounded-2xl bg-lavender/70 p-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-light text-xl font-extrabold text-brand">{(p.name || '?')[0]}</span>
              <div>
                <p className="text-lg font-extrabold">{p.name}</p>
                <p className="text-sm"><Rating value={p.rating} /> <span className="text-gray-500">• {ride.passengerRides ?? 0} ride{ride.passengerRides === 1 ? '' : 's'}</span></p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-lavender/50 p-5 text-center">
              <div className="flex justify-center gap-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setStars(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>
                    <Star size={38} className={n <= stars ? 'fill-amber-400 text-amber-400' : 'text-amber-400'} strokeWidth={1.5} />
                  </button>
                ))}
              </div>
              <p className="mt-3 h-7 text-xl font-extrabold">{LABELS[stars]}</p>
            </div>

            <p className="mt-4 text-sm font-semibold">Select Compliments <span className="font-normal text-gray-500">(optional)</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TAGS.map((t) => (
                <button key={t.id} type="button" onClick={() => toggle(t.id)}
                  className={`rounded-full px-4 py-2 text-sm font-medium ${tags.includes(t.id) ? 'bg-brand text-white' : 'bg-lavender/80 hover:bg-brand-light'}`}>
                  {t.label}
                </button>
              ))}
            </div>

            <label htmlFor="note" className="mt-5 block text-sm font-semibold">Private Note <span className="font-normal text-gray-500">(optional)</span></label>
            <textarea id="note" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="Leave feedback or a note about the passenger…"
              className="mt-2 w-full resize-none rounded-2xl bg-lavender/70 p-4 text-sm outline-none ring-brand focus:ring-2" />

            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <button onClick={submit} disabled={!stars || busy === 'rate'}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
              {busy === 'rate' ? 'Submitting…' : <>Submit Rating &amp; Find Next Ride <ArrowRight size={18} /></>}
            </button>
            <button onClick={() => onFinish('')}
              className="mt-3 w-full rounded-full bg-lavender py-4 font-semibold hover:bg-brand-light">Return to Captain Home</button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl bg-lavender/60 p-4">
            <div className="flex items-center gap-3 text-sm">
              <Headset size={20} className="text-mint-dark" />
              <div><p className="font-bold">Captain Support Desk</p><p className="text-xs text-gray-600">Direct priority line for female captains</p></div>
            </div>
            <a href="tel:1099" className="rounded-full bg-brand-light px-4 py-2 text-sm font-bold text-brand hover:bg-pink-200">Call 1099</a>
          </div>
        </div>
      </div>
    </div>
  );
}
