import { useState } from 'react';
import {
  ArrowRight, Banknote, Check, CheckCircle2, ChevronDown, FileText, HandHeart, Info, RotateCcw, Siren, Star,
} from 'lucide-react';
import { api } from '../api';
import { printReceipt, tripCode } from '../receipt';
import MapPicker from './MapPicker';

const short = (a) => a.split(',').slice(0, 2).join(',');
const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent Service!'];
const TAGS = [
  { id: 'punctual', label: 'Punctual & Safe' },
  { id: 'respectful', label: 'Polite & Respectful' },
  { id: 'clean', label: 'Clean Vehicle' },
  { id: 'navigation', label: 'Great Navigation' },
];
const TIPS = [30, 50, 100];

export default function RideCompleted({ ride, onFinish, onReturnRide }) {
  const d = ride.driver || {};
  const v = d.vehicle || {};
  const firstName = (d.name || 'your captain').split(' ')[0];
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [tip, setTip] = useState(0);
  const [custom, setCustom] = useState(false);
  const [note, setNote] = useState('');
  const [paid, setPaid] = useState(!!ride.paidAt);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const total = ride.finalFare + (tip || 0);
  const time = new Date(ride.completedAt || Date.now()).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });

  const confirmPaid = async () => {
    setError('');
    setBusy('paid');
    try { await api(`/rides/${ride._id}/paid`, { method: 'POST' }); setPaid(true); }
    catch (e) { setError(e.message); }
    finally { setBusy(''); }
  };

  const submit = async () => {
    setError('');
    setBusy('rate');
    try {
      await api(`/rides/${ride._id}/rate`, { method: 'POST', body: { stars, comment: note, tags, tip } });
      onFinish('Thank you! Your rating has been submitted.');
    } catch (e) { setError(e.message); setBusy(''); }
  };

  const toggleTag = (id) => setTags((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-8">
      {/* Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark"><CheckCircle2 size={28} /></span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-mint/60 px-3 py-1 font-bold text-mint-dark">✓ Ride Completed Safely</span>
              <span className="text-gray-500">TRIP #{tripCode(ride)}</span>
            </p>
            <p className="mt-1 font-bold">{short(ride.pickup.address)} <span className="text-brand">→</span> {short(ride.dropoff.address)}</p>
            <p className="text-xs text-gray-600">
              {ride.distanceKm} km • Completed at {time}{v.number ? ` • ${[v.model, `(${v.number})`].filter(Boolean).join(' ')}` : ''}
            </p>
          </div>
        </div>
        <button onClick={() => printReceipt(ride, tip)}
          className="flex items-center gap-2 rounded-full bg-lavender px-5 py-3 text-sm font-semibold text-brand hover:bg-brand-light">
          <FileText size={16} /> Download Receipt
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.15fr)]">
        {/* Payment + map */}
        <div className="min-w-0 space-y-6">
          <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
            <h2 className="flex items-center gap-2 text-xl font-extrabold"><Banknote size={22} className="text-brand" /> Cash Payment Due</h2>
            <div className="mt-4 rounded-2xl bg-lavender/70 p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-600">
                <span>TOTAL PAYABLE FARE</span>
                <span className="rounded-full bg-brand-light px-3 py-1 text-brand">Cash on Dropoff</span>
              </div>
              <p className="mt-2 text-brand"><span className="text-lg font-bold">PKR</span> <span className="text-6xl font-extrabold">{ride.finalFare}</span></p>
              <p className="mt-2 text-sm text-gray-700">
                Please hand exact cash of <b>PKR {total}</b>{tip > 0 && <> (fare + PKR {tip} tip)</>} to <b className="text-brand">Captain {d.name}</b>.
              </p>
            </div>

            <button onClick={() => setOpen(!open)} className="mt-5 flex w-full items-center justify-between text-sm font-semibold">
              <span className="flex items-center gap-2"><Info size={16} /> Fare Breakdown</span>
              <ChevronDown size={18} className={`transition ${open ? 'rotate-180' : ''}`} />
            </button>
            {open && (
              <div className="mt-3 space-y-2 border-t pt-3 text-sm text-gray-700">
                <p className="flex justify-between"><span>Your offer</span><span>PKR {ride.offeredFare}</span></p>
                <p className="flex justify-between"><span>Agreed with captain</span><span>PKR {ride.finalFare}</span></p>
                <p className="flex justify-between"><span>Distance</span><span>{ride.distanceKm} km</span></p>
                {tip > 0 && <p className="flex justify-between"><span>Tip</span><span>PKR {tip}</span></p>}
                <p className="flex justify-between border-t pt-2 text-base font-extrabold text-ink">
                  <span>Total Due</span><span className="text-brand">PKR {total}</span>
                </p>
              </div>
            )}

            <button onClick={confirmPaid} disabled={paid || busy === 'paid'}
              className={`mt-5 flex w-full items-center justify-center gap-2 rounded-full py-4 font-bold text-white shadow-lg ${paid ? 'bg-mint-dark' : 'bg-mint-dark hover:opacity-90'} disabled:opacity-90`}>
              <Check size={18} /> {paid ? 'Cash Paid & Confirmed' : busy === 'paid' ? 'Confirming…' : 'Cash Paid & Confirmed'}
            </button>
            {!paid && <p className="mt-2 text-center text-xs text-gray-500">Tap once you have handed the cash to your captain.</p>}
          </div>

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <p className="mb-3 font-bold">Trip Route Map</p>
            <MapPicker height={180} className="!rounded-xl" zoomControl={false}
              pickup={{ lat: plat, lng: plng }} dropoff={{ lat: dlat, lng: dlng }} />
          </div>
        </div>

        {/* Rating */}
        <div className="min-w-0 rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
          <h2 className="text-2xl font-extrabold">Rate Your Captain</h2>
          <p className="text-sm text-gray-600">How was your journey with Captain {firstName}?</p>

          <div className="mt-4 flex items-center gap-4 rounded-2xl bg-lavender/70 p-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-light text-xl font-extrabold text-brand">
              {(d.name || '?')[0]}
            </span>
            <div className="min-w-0">
              <p className="text-lg font-extrabold">Capt. {d.name}</p>
              <p className="text-sm text-gray-600">{[v.model, v.number].filter(Boolean).join(' • ')}</p>
              <p className="text-sm font-bold">★ {d.rating ? d.rating.toFixed(2) : 'New'}{' '}
                <span className="font-normal text-gray-500">({ride.driverTrips ?? 0} ride{ride.driverTrips === 1 ? '' : 's'})</span></p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs font-semibold tracking-wide text-gray-500">TAP STARS TO RATE</p>
          <div className="mt-2 flex justify-center gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setStars(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>
                <Star size={40} className={n <= stars ? 'fill-brand text-brand' : 'text-brand'} strokeWidth={1.5} />
              </button>
            ))}
          </div>
          <p className="mt-3 h-7 text-center text-xl font-extrabold text-brand">{LABELS[stars]}</p>

          <p className="mt-4 text-sm font-semibold">What went exceptionally well? <span className="font-normal text-gray-500">(optional)</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {TAGS.map((t) => (
              <button key={t.id} type="button" onClick={() => toggleTag(t.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${tags.includes(t.id) ? 'bg-brand text-white' : 'bg-lavender/80 hover:bg-brand-light'}`}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-2xl bg-lavender/60 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <HandHeart size={18} className="text-brand" /> Add a Tip for Captain {firstName} <span className="font-normal text-gray-500">(100% goes to driver)</span>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {TIPS.map((n) => (
                <button key={n} type="button" onClick={() => { setCustom(false); setTip(tip === n ? 0 : n); }}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${!custom && tip === n ? 'bg-brand text-white' : 'bg-white hover:bg-brand-light'}`}>
                  +Rs. {n}
                </button>
              ))}
              {custom ? (
                <input type="number" min="0" max="5000" autoFocus placeholder="Rs." value={tip || ''}
                  onChange={(e) => setTip(Math.max(0, Math.min(5000, Number(e.target.value) || 0)))}
                  className="w-24 rounded-full bg-white px-4 py-2 text-sm outline-none ring-1 ring-brand" />
              ) : (
                <button type="button" onClick={() => { setCustom(true); setTip(0); }}
                  className="rounded-full bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-light">Custom Tip</button>
              )}
            </div>
          </div>

          <label htmlFor="note" className="mt-6 block text-sm font-semibold">Leave a note for Capt. {firstName} <span className="font-normal text-gray-500">(optional)</span></label>
          <textarea id="note" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder={`Share your experience with Captain ${firstName}... (e.g. Felt very safe, peaceful journey!)`}
            className="mt-2 w-full resize-none rounded-2xl bg-lavender/70 p-4 text-sm outline-none ring-brand focus:ring-2" />

          {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button onClick={submit} disabled={!stars || busy === 'rate'}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
            {busy === 'rate' ? 'Submitting…' : <>Submit Rating &amp; Finish <ArrowRight size={18} /></>}
          </button>
          <p className="mt-3 text-center text-xs text-gray-500">
            Your feedback directly protects and maintains Voyago&apos;s high safety charter for women across Pakistan.
          </p>
        </div>
      </div>

      {/* Bottom actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-lavender/60 p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark"><Siren size={22} /></span>
          <div className="text-sm">
            <p className="font-bold">Anything wrong with this trip?</p>
            <p className="text-xs text-gray-600">Call the Women&apos;s Safety Helpline <a href="tel:1099" className="font-bold text-brand">1099</a> any time.</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={onReturnRide}
            className="flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-brand shadow-sm hover:bg-brand-light">
            <RotateCcw size={16} /> Book Return Ride
          </button>
          <button onClick={() => onFinish('')}
            className="rounded-full bg-white px-5 py-3 text-sm font-semibold shadow-sm hover:bg-brand-light">Return to Home</button>
        </div>
      </div>
    </div>
  );
}
