import { useEffect, useRef, useState } from 'react';
import { useConfirm } from './ConfirmDialog';
import { Check, Phone, Route as RouteIcon, ShieldCheck, Share2, Shield, Clock, X, Copy, Users } from 'lucide-react';
import { api } from '../api';
import { vehicleIcon, vehicleName } from '../vehicles';
import { useAuth } from '../context/AuthContext';
import { distanceKm, etaMinutes, formatDistance } from '../geo';
import MapPicker from './MapPicker';
import MapControls from './MapControls';

const short = (a) => a.split(',').slice(0, 2).join(',');

export default function DriverOnTheWay({ ride, driverPos, onChange }) {
  const confirm = useConfirm();
  const { user } = useAuth();
  const contact = user.emergencyContact?.phone && user.emergencyContact.autoShare !== false ? user.emergencyContact : null;
  const [map, setMap] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [fareNote, setFareNote] = useState('');

  // Sharing: who else is in the vehicle, and what she pays
  const names = (ride.coRiders || []).map((r) => r.name).filter(Boolean);
  const shared = names.length > 0 || (ride.shareCount || 1) > 1;
  const fareFinal = ride.status === 'in_progress';
  const joinedText = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] || 'another passenger';

  // Tell her when her fare changes (it drops when another passenger's ride starts)
  const prevFare = useRef(ride.finalFare);
  useEffect(() => {
    if (prevFare.current === ride.finalFare) return undefined;
    setFareNote(ride.finalFare < prevFare.current
      ? `Good news: your fare is now PKR ${ride.finalFare}, because the trip fare is shared with ${joinedText}.`
      : `Your fare is now PKR ${ride.finalFare}.`);
    prevFare.current = ride.finalFare;
    const t = setTimeout(() => setFareNote(''), 10000);
    return () => clearTimeout(t);
  }, [ride.finalFare]); // eslint-disable-line react-hooks/exhaustive-deps

  const d = ride.driver || {};
  const v = d.vehicle || {};
  const firstName = (d.name || 'Your captain').split(' ')[0];
  const [plng, plat] = ride.pickup.location.coordinates;
  const [dlng, dlat] = ride.dropoff.location.coordinates;
  const pickup = { lat: plat, lng: plng };
  const dropoff = { lat: dlat, lng: dlng };
  const inRide = ride.status === 'in_progress';
  const arrived = ride.status === 'arrived';
  const target = inRide ? dropoff : pickup;

  // Distance and ETA from the captain's live position
  const km = driverPos ? distanceKm(driverPos, target) : null;
  const eta = km != null ? etaMinutes(km) : null;
  const TypeIcon = vehicleIcon(v.type);
  const rideMins = Math.max(2, Math.round((ride.distanceKm / 30) * 60));

  const title = inRide ? 'Your ride is in progress' : arrived ? `Captain ${firstName} has arrived` : `Captain ${firstName} is on her way`;
  const sub = inRide ? `Heading to ${short(ride.dropoff.address)}`
    : arrived ? 'Share your PIN with her to start the ride'
    : 'Please be ready at your pickup point';

  const sharePin = async () => {
    const text = `My Voyago start-ride PIN is ${ride.startPin}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(ride.startPin); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* cancelled */ }
  };

  const shareTrip = () => {
    const link = `${window.location.origin}/track/${ride.shareToken}`;
    const msg = `I'm on a Voyago ride with Capt. ${d.name}${v.number ? ` (${v.model ? `${v.model}, ` : ''}${v.number})` : ''}. Follow my trip live: ${link}`;
    // With a saved guardian the message goes straight to her chat (03XX... -> 92XX...)
    const to = contact ? `92${contact.phone.replace(/^0/, '')}` : '';
    window.open(`https://wa.me/${to}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  const cancel = async () => {
    const yes = await confirm({ title: 'Cancel this ride?', message: 'Your captain is already on the way. You can request a new ride afterwards.', confirmText: 'Cancel Ride', cancelText: 'Keep Ride', danger: true });
    if (!yes) return;
    setBusy(true);
    try {
      const res = await api(`/rides/${ride._id}/cancel`, { method: 'PATCH' });
      onChange(res.ride);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <div>
      {/* Status banner */}
      <div className="bg-gradient-to-r from-brand to-rose-700 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <div className="flex items-start gap-3">
            <span className="mt-2 h-3 w-3 shrink-0 animate-pulse rounded-full bg-mint" />
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-xl font-extrabold sm:text-2xl">{title}</h1>
                {eta != null && (
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                    {inRide ? `${eta} min${eta === 1 ? '' : 's'} to destination` : arrived ? 'At your pickup' : `Arriving in ${eta} min${eta === 1 ? '' : 's'} (${formatDistance(km)})`}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-white/85">{sub}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!inRide && ride.startPin && (
              <div className="flex items-center gap-4 rounded-2xl bg-white px-4 py-2 text-ink">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">Start ride PIN</p>
                  <p className="font-mono text-3xl font-extrabold tracking-widest text-brand">{ride.startPin}</p>
                </div>
                <button onClick={sharePin}
                  className="flex items-center gap-1.5 rounded-full bg-brand-light px-3 py-1.5 text-xs font-bold text-brand hover:bg-pink-200">
                  {copied ? <><Check size={13} /> COPIED</> : <><Copy size={13} /> SHARE PIN</>}
                </button>
              </div>
            )}
            <span className="hidden items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold lg:inline-flex">
              <ShieldCheck size={16} /> Command Center Live Sync
            </span>
          </div>
        </div>
      </div>

      {fareNote && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-8">
          <p className="animate-pop-in flex items-start gap-2 rounded-2xl bg-mint/50 p-4 text-sm font-semibold text-mint-dark">
            <Users size={18} className="mt-0.5 shrink-0" /> {fareNote}
          </p>
        </div>
      )}

      <div data-reveal-group className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Map */}
        <div className="min-w-0 space-y-4">
          <div className="relative overflow-hidden rounded-[2rem] shadow-xl shadow-brand/10">
            <MapPicker height={520} className="!rounded-[2rem]" zoomControl={false} onMap={setMap}
              pickup={pickup} dropoff={inRide ? dropoff : undefined}
              driver={driverPos ? { ...driverPos, label: `Capt. ${firstName}` } : null}
              line={driverPos ? [driverPos, target] : undefined} fitKey={ride.status}
              pickupLabel={inRide ? undefined : `Your Pickup Point — ${short(ride.pickup.address)}`}
              dropoffLabel={inRide ? short(ride.dropoff.address) : undefined} />
            <MapControls map={map} bottom="bottom-32"
              onLocate={() => map?.setView([target.lat, target.lng], 15)} />
            <div className="absolute inset-x-4 bottom-4 z-[500] flex items-center gap-4 rounded-3xl bg-white/95 p-4 shadow">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Clock size={22} /></span>
              <div className="min-w-0">
                {eta != null ? (
                  <p><span className="text-3xl font-extrabold text-brand">{eta}</span> <b>min{eta === 1 ? '' : 's'} away</b>{' '}
                    <span className="text-xs text-gray-500">({formatDistance(km)} remaining)</span></p>
                ) : (
                  <p className="font-bold">Waiting for {firstName}&apos;s live location…</p>
                )}
                <p className="truncate text-xs text-gray-600">
                  {inRide ? `Destination: ${short(ride.dropoff.address)}` : `Pickup: ${short(ride.pickup.address)}`}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark"><RouteIcon size={22} /></span>
            <div className="min-w-0 text-sm">
              <p className="truncate font-bold">Destination: {short(ride.dropoff.address)}</p>
              <p className="text-gray-600">Est. Ride Duration: {rideMins} mins • {ride.distanceKm} km</p>
            </div>
          </div>
        </div>

        {/* Captain */}
        <div className="min-w-0 space-y-4">
          <div className="rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5">
            <p className="text-right text-xs text-gray-500">ID #VY-{String(d._id || '').slice(-4).toUpperCase()}</p>
            <div className="mt-1 flex items-center gap-4">
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand">
                <TypeIcon size={34} />
              </span>
              <div>
                <h2 className="text-2xl font-extrabold">Capt. {d.name}</h2>
                <p className="mt-1 text-sm">
                  <span className="font-bold">★ {d.rating ? d.rating.toFixed(2) : 'New'}</span>{' '}
                  <span className="text-gray-500">({ride.driverTrips ?? 0} trip{ride.driverTrips === 1 ? '' : 's'})</span>
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-lavender/70 p-4">
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold">{v.model || vehicleName(v.type)}</p>
                <p className="text-xs capitalize text-gray-600">{vehicleName(v.type)}</p>
              </div>
              <span className="shrink-0 rounded-lg bg-white px-3 py-2 font-mono text-lg font-extrabold tracking-wider shadow-sm">{v.number}</span>
            </div>

            {shared && (
              <div className="mt-5 rounded-2xl bg-brand-light/50 p-4 text-sm">
                <p className="flex items-center gap-2 font-bold"><Users size={16} className="text-brand" /> Shared ride</p>
                <p className="mt-1 text-gray-600">
                  Riding with {joinedText}.{ride.tripFare ? ` The trip fare of PKR ${ride.tripFare} is divided equally between everyone on board.` : ''}
                </p>
              </div>
            )}

            <div className="mt-5 flex items-end justify-between">
              <div>
                <p className="text-xs text-gray-500">{fareFinal ? 'Your fare' : shared ? 'Your share (estimate)' : 'Fare'}</p>
                <p className="text-2xl font-extrabold text-brand">{shared && !fareFinal ? '≈ ' : ''}PKR {ride.finalFare}</p>
                {shared && !fareFinal && <p className="text-[11px] text-gray-500">Final once your ride starts</p>}
              </div>
              <span className="rounded-full bg-lavender px-3 py-1 text-xs font-medium">Cash on Dropoff</span>
            </div>

            <a href={`tel:${d.phone}`}
              className="mt-5 flex items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark">
              <Phone size={18} /> Call Captain
            </a>

            <button onClick={shareTrip}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-mint/60 py-4 font-bold text-mint-dark hover:bg-mint">
              <Share2 size={18} /> {contact ? `Share Live Trip with ${contact.name.split(' ')[0]}${contact.relation ? ` (${contact.relation})` : ''}` : 'Share Live Trip with Family (WhatsApp)'}
            </button>

            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {!inRide && (
              <button onClick={cancel} disabled={busy}
                className="mx-auto mt-5 flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 disabled:opacity-60">
                <X size={15} /> Cancel Ride
              </button>
            )}
          </div>

          <div className="rounded-[2rem] bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-light text-brand"><Shield size={18} /></span>
              <p className="font-extrabold">Active Female Safety Shield</p>
              <span className="ml-auto h-2.5 w-2.5 rounded-full bg-mint-dark" />
            </div>
            <p className="mt-3 text-sm text-gray-600">
              Your trip is telemetrically watched by Voyago Central Response Lahore.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
