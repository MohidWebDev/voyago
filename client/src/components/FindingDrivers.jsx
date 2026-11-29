import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Car, CarTaxiFront, Bike, CircleCheck, CirclePlus, Clock, IdCard, KeyRound,
  Mic, Navigation, Radar, Share2, ShieldCheck, Zap, Timer,
} from 'lucide-react';
import { api } from '../api';
import { useSocketEvents } from '../context/SocketContext';
import MapPicker from './MapPicker';
import MapControls from './MapControls';

const WINDOW_MS = 5 * 60 * 1000;
const RAISE = 50;
const short = (a) => a.split(',').slice(0, 2).join(',');
const first = (n) => n.split(' ')[0];
const TYPE_ICON = { car: Car, rickshaw: CarTaxiFront, bike: Bike };
const TYPE_NAME = { car: 'Comfort Car', rickshaw: 'Rickshaw', bike: 'Pink Scooty' };

const SHIELD = [
  { icon: KeyRound, title: 'Secret 4-Digit PIN', text: 'Required before engine starts' },
  { icon: Mic, title: 'Trip Audio Guard', text: 'Encrypted in-cabin safety link' },
  { icon: Share2, title: 'Live WhatsApp Track', text: 'Auto-shared with trusted family' },
  { icon: IdCard, title: 'NADRA Matched', text: 'Captain verified prior to dispatch' },
];

function useCountdown(expiresAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, (expiresAt ? new Date(expiresAt).getTime() : now + WINDOW_MS) - now);
  const s = Math.ceil(left / 1000);
  return { left, text: `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` };
}

export default function FindingDrivers({ ride, onChange, onBack, onCancelled }) {
  const [offers, setOffers] = useState([]);
  const [nearby, setNearby] = useState(null);
  const [map, setMap] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [busy, setBusy] = useState(false);
  const { left, text } = useCountdown(ride.expiresAt);

  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const pickup = { lat: plat, lng: plng };
  const dropoff = { lat: dlat, lng: dlng };

  const loadOffers = useCallback(() => {
    api(`/rides/${ride._id}/offers`).then((d) => setOffers(d.offers)).catch(() => {});
  }, [ride._id]);

  useEffect(() => {
    loadOffers();
    const t = setInterval(loadOffers, 6000); // fallback if a socket event is missed
    return () => clearInterval(t);
  }, [loadOffers]);
  useSocketEvents({ 'offer:new': loadOffers });

  useEffect(() => {
    const load = () =>
      api('/rides/nearby', { method: 'POST', body: { lat: plat, lng: plng } }).then(setNearby).catch(() => {});
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [plat, plng]);

  const accept = async (o) => {
    setError('');
    setBusyId(o._id);
    try {
      const d = await api(`/rides/${ride._id}/offers/${o._id}/accept`, { method: 'POST' });
      onChange(d.ride);
    } catch (e) {
      setError(e.message);
      loadOffers();
    } finally {
      setBusyId(null);
    }
  };

  const decline = (o) => {
    setOffers((list) => list.filter((x) => x._id !== o._id));
    api(`/rides/${ride._id}/offers/${o._id}/reject`, { method: 'POST' }).catch(() => {});
  };

  const raise = async () => {
    setError('');
    setBusy(true);
    try {
      const d = await api(`/rides/${ride._id}/fare`, { method: 'PATCH', body: { offeredFare: ride.offeredFare + RAISE } });
      onChange(d.ride);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const cancel = async (msg, after) => {
    if (!window.confirm(msg)) return;
    setBusy(true);
    try {
      await api(`/rides/${ride._id}/cancel`, { method: 'PATCH' });
      after();
    } catch (e) { setError(e.message); setBusy(false); }
  };

  const reviewing = nearby?.byType?.[ride.vehicleType]?.count ?? 0;
  const offeredIds = new Set(offers.map((o) => String(o.driver._id)));
  const captains = [
    ...offers.filter((o) => o.location).map((o) => ({
      ...o.location,
      label: `${first(o.driver.name)}${o.distanceKm != null ? ` (${o.distanceKm} km)` : ''}${o.etaMin ? ` • ${o.etaMin} min ETA` : ''}`,
    })),
    ...(nearby?.drivers || []).filter((c) => !offeredIds.has(String(c.id))),
  ];

  return (
    <div>
      {/* Top bar */}
      <div className="mb-5 flex flex-wrap items-center gap-3 text-sm">
        <button onClick={() => cancel('Cancel this request and go back to ride options?', onBack)} disabled={busy}
          className="flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold text-brand shadow-sm hover:bg-brand-light">
          <ArrowLeft size={16} /> Back to Ride Options
        </button>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 rounded-full bg-white px-4 py-2 shadow-sm">
          <Navigation size={15} className="text-brand" />
          <span className="font-medium">{short(ride.pickup.address)}</span> <ArrowRight size={14} className="text-gray-400" />
          <span className="font-medium">{short(ride.dropoff.address)}</span>
          <span className="text-gray-500">• {ride.distanceKm} km •</span>
          <b className="text-brand">Offered: Rs. {ride.offeredFare}</b>
        </div>
        <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-mint/60 px-3 py-2 text-xs font-semibold text-mint-dark">
          <span className="h-2 w-2 rounded-full bg-mint-dark" /> Live Broadcast Active • {reviewing} female captain{reviewing === 1 ? '' : 's'} reviewing
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {/* Seeking */}
          <div className="rounded-[2rem] bg-white p-5 shadow-xl shadow-brand/5">
            <div className="flex flex-wrap items-center gap-4">
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/40">
                <span className="absolute inset-0 animate-ping rounded-full bg-brand/30" />
                <Radar size={28} className="relative" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-extrabold">Seeking Nearby Female Captains</h2>
                <span className="mt-1 inline-block rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-bold text-brand">Active</span>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-600">
                  <Timer size={13} /> <b className="font-mono">{text}</b> remaining until request expires
                </p>
              </div>
              <div className="flex gap-2">
                <button onClick={raise} disabled={busy}
                  className="flex items-center gap-2 rounded-full bg-lavender px-4 py-3 text-sm font-semibold text-brand hover:bg-brand-light disabled:opacity-60">
                  <CirclePlus size={16} /> Raise Offer (+Rs. {RAISE})
                </button>
                <button onClick={() => cancel('Cancel this ride request?', onCancelled)} disabled={busy}
                  className="rounded-full bg-lavender px-5 py-3 text-sm font-semibold hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
                  Cancel
                </button>
              </div>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-lavender">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${Math.min(100, (left / WINDOW_MS) * 100)}%` }} />
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          {/* Offers */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-extrabold">
                Incoming Offers
                <span className="rounded-full bg-mint/60 px-2.5 py-0.5 text-xs font-semibold text-mint-dark">{offers.length} Real-time</span>
              </h2>
              <span className="text-xs text-gray-500">Ranked by match &amp; closeness</span>
            </div>

            {offers.length === 0 ? (
              <p className="rounded-2xl bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
                No offers yet. Captains nearby are reviewing your request. You can raise your offer to attract more.
              </p>
            ) : (
              <div className="space-y-4">
                {offers.map((o, i) => {
                  const diff = o.price - ride.offeredFare;
                  const TypeIcon = TYPE_ICON[o.driver.vehicle?.type] || Car;
                  const best = i === 0 && diff <= 0;
                  const v = o.driver.vehicle || {};
                  return (
                    <div key={o._id} className="relative overflow-hidden rounded-[2rem] bg-white p-5 shadow-sm">
                      {best && (
                        <span className="absolute right-0 top-0 inline-flex items-center gap-1.5 rounded-bl-2xl bg-mint px-4 py-1.5 text-xs font-bold text-mint-dark">
                          <CircleCheck size={13} /> {diff === 0 ? 'Exact Match & Recommended' : 'Recommended'}
                        </span>
                      )}
                      <div className="flex flex-wrap items-start justify-between gap-3 pt-3">
                        <div className="flex min-w-0 items-center gap-4">
                          <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand">
                            <TypeIcon size={28} />
                            <ShieldCheck size={18} className="absolute -bottom-1 -right-1 rounded-full bg-white p-0.5 text-mint-dark" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-lg font-bold">
                              Capt. {o.driver.name}{' '}
                              <span className="rounded-full bg-lavender px-2 py-0.5 align-middle text-xs font-semibold">
                                ★ {o.driver.rating ? o.driver.rating.toFixed(2) : 'New'}
                                {o.driver.ratingCount ? ` (${o.driver.ratingCount})` : ''}
                              </span>
                            </p>
                            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-gray-700">
                              <TypeIcon size={14} className="text-brand" />
                              {v.model || TYPE_NAME[v.type]}
                              {v.number && <span className="rounded bg-lavender px-1.5 font-mono text-xs">{v.number}</span>}
                              <span className="text-gray-500">• {o.trips} trip{o.trips === 1 ? '' : 's'}</span>
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {diff === 0 && <p className="text-[11px] font-bold uppercase tracking-wide text-mint-dark">Accepted your offer</p>}
                          {diff > 0 && <span className="rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-bold text-brand">+Rs. {diff} Counter</span>}
                          {diff < 0 && <span className="rounded-full bg-mint/60 px-2.5 py-0.5 text-xs font-bold text-mint-dark">Budget Option (-Rs. {-diff})</span>}
                          <p className="text-3xl font-extrabold text-brand">Rs. {o.price}</p>
                          {o.etaMin != null && (
                            <p className="flex items-center justify-end gap-1.5 text-xs text-gray-600">
                              {o.etaMin <= 2 ? <Zap size={13} className="text-brand" /> : <Clock size={13} />}
                              {o.etaMin} min{o.etaMin === 1 ? '' : 's'} ({o.distanceKm} km away)
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-[2fr_1fr] gap-3">
                        <button onClick={() => accept(o)} disabled={busyId === o._id}
                          className={`flex items-center justify-center gap-2 rounded-full py-3 text-sm font-bold disabled:opacity-60 ${best ? 'bg-brand text-white shadow-lg shadow-brand/30 hover:bg-brand-dark' : 'bg-lavender text-brand hover:bg-brand-light'}`}>
                          <CircleCheck size={16} /> {best && diff === 0 ? 'Accept Ride' : `Accept at Rs. ${o.price}`}
                        </button>
                        <button onClick={() => decline(o)}
                          className="rounded-full bg-lavender/70 py-3 text-sm font-semibold hover:bg-red-50 hover:text-red-600">
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Map + safety */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
            <MapPicker height={500} className="!rounded-[2rem]" zoomControl={false} onMap={setMap}
              pickup={pickup} dropoff={dropoff} captains={captains}
              pickupLabel={`You (${ride.pickup.address.split(',')[0]})`} dropoffLabel={ride.dropoff.address.split(',')[0]} />
            <MapControls map={map} bottom="bottom-24" onLocate={() => map?.setView([plat, plng], 15)} />
            <div className="absolute inset-x-4 bottom-4 z-[500] flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Navigation size={18} /></span>
              <div className="min-w-0 text-sm">
                <p className="truncate font-bold">{short(ride.pickup.address)} → {short(ride.dropoff.address)}</p>
                <p className="text-xs text-gray-600">
                  Estimated Travel Time: {Math.max(2, Math.round((ride.distanceKm / 30) * 60))} mins ({ride.distanceKm} km)
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint text-mint-dark"><ShieldCheck size={20} /></span>
              <div>
                <p className="font-extrabold">Voyago Female Safety Shield</p>
                <p className="text-xs text-mint-dark">24/7 Command Center Telemetry</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {SHIELD.map(({ icon: Icon, title, text: t }) => (
                <div key={title} className="flex items-start gap-3 rounded-xl bg-lavender/60 p-3">
                  <Icon size={16} className="mt-0.5 shrink-0 text-mint-dark" />
                  <div><p className="text-sm font-semibold">{title}</p><p className="text-xs text-gray-600">{t}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-brand-light/60 p-3">
              <div className="text-sm"><p className="font-bold">Women&apos;s Safety Helpline 1099</p><p className="text-xs text-gray-600">Immediate Punjab / Sindh Police Bridge</p></div>
              <a href="tel:1099" className="shrink-0 rounded-full bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-brand-dark">Call 1099</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
