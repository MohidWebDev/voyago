import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, Home, LogOut, MapPin, Pencil, Save, Smartphone, Trash2 } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import PhoneInput from '../components/PhoneInput';
import PlaceSearch from '../components/PlaceSearch';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const toDigits = (p) => (p ? p.replace(/^0/, '') : ''); // 03001234567 -> 3001234567
const fmtPhone = (p) => (p ? `+92 ${p.slice(1, 4)} ${p.slice(4)}` : '');
const PLACES = [
  { key: 'home', title: 'Home Location', icon: Home, empty: 'Add your home address' },
  { key: 'office', title: 'Work / Commercial Destination', icon: Briefcase, empty: 'Add your work address' },
];

// One saved address (label + address) that can be changed with the place search
function PlaceRow({ title, icon: Icon, empty, value, onChange, readOnly }) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState('');
  const [picked, setPicked] = useState(null);

  const start = () => { setLabel(value?.label || ''); setPicked(value || null); setEditing(true); };
  const done = () => {
    if (picked) onChange({ ...picked, label: label.trim() || picked.address.split(',')[0] });
    setEditing(false);
  };

  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Icon size={15} className="text-brand" /> {title}</p>
      {editing ? (
        <div className="space-y-2 rounded-3xl bg-lavender/70 p-4">
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Name (e.g. Model Town Residence)" maxLength={40}
            className="w-full rounded-full bg-white px-4 py-2.5 text-sm outline-none ring-brand focus:ring-2" />
          <PlaceSearch placeholder="Search the address" icon={MapPin} value={picked?.address} active
            onSelect={(p) => setPicked(p)} />
          <div className="flex gap-2">
            <button type="button" onClick={done} disabled={!picked}
              className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50">Done</button>
            <button type="button" onClick={() => setEditing(false)} className="rounded-full bg-white px-5 py-2 text-sm font-semibold">Cancel</button>
            {value && <button type="button" onClick={() => { onChange(null); setEditing(false); }}
              className="ml-auto flex items-center gap-1 text-sm text-red-600 hover:underline"><Trash2 size={14} /> Remove</button>}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-3xl bg-lavender/70 p-4">
          <div className="flex min-w-0 items-start gap-3">
            <MapPin size={18} className="mt-1 shrink-0 text-brand" />
            <div className="min-w-0">
              {value ? (
                <><p className="truncate text-lg font-extrabold">{value.label || value.address.split(',')[0]}</p>
                  <p className="text-sm text-gray-600">{value.address}</p></>
              ) : <p className="text-sm text-gray-500">{empty}</p>}
            </div>
          </div>
          {!readOnly && (
            <button type="button" onClick={start} aria-label={`Edit ${title}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm hover:bg-brand-light"><Pencil size={15} /></button>
          )}
        </div>
      )}
    </div>
  );
}

export default function PassengerProfile() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [rides, setRides] = useState(null);
  const [form, setForm] = useState(null);
  const [initial, setInitial] = useState(null);
  const [editing, setEditing] = useState(false); // the profile is read-only until Edit Profile is tapped
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [delPw, setDelPw] = useState('');

  const seed = (u) => ({
    name: u.name,
    phone: toDigits(u.phone),
    places: { home: u.savedPlaces?.home?.address ? u.savedPlaces.home : null, office: u.savedPlaces?.office?.address ? u.savedPlaces.office : null },
  });

  useEffect(() => {
    api('/profile').then((d) => { setRides(d.ridesCompleted); const s = seed(d.user); setForm(s); setInitial(s); });
  }, []);

  const dirty = useMemo(() => form && JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  if (!form) return <div className="min-h-screen"><AppHeader /><p className="p-8">Loading…</p></div>;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const phoneChanged = form.phone !== initial.phone;
  const member = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '';

  const save = async () => {
    setMsg({ type: '', text: '' });
    if (form.name.trim().length < 2) return setMsg({ type: 'error', text: 'Please enter your full name' });
    if (!/^3\d{9}$/.test(form.phone)) return setMsg({ type: 'error', text: 'Enter a valid mobile number' });
    setBusy(true);
    try {
      const body = {
        name: form.name,
        phone: `0${form.phone}`,
        savedPlaces: { home: form.places.home, office: form.places.office },
      };
      if (phoneChanged) body.currentPassword = password;
      const d = await api('/profile', { method: 'PATCH', body });
      await refreshUser();
      const s = seed(d.user);
      setForm(s); setInitial(s); setEditing(false); setPassword('');
      setMsg({ type: 'ok', text: 'Your profile has been updated.' });
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally { setBusy(false); }
  };

  const discard = () => { setForm(initial); setEditing(false); setPassword(''); setMsg({ type: '', text: '' }); };

  const remove = async () => {
    setBusy(true);
    try {
      await api('/profile', { method: 'DELETE', body: { password: delPw } });
      logout();
      navigate('/', { replace: true });
    } catch (e) { setMsg({ type: 'error', text: e.message }); setDeleting(false); setDelPw(''); setBusy(false); }
  };

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <div className="mb-6 flex items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="Go back"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm hover:bg-brand-light"><ArrowLeft size={18} /></button>
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">Passenger Profile</h1>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
          {/* Left */}
          <div className="min-w-0 space-y-4">
            <div className="rounded-[2rem] bg-white p-6 text-center shadow-sm">
              <span className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-brand-light text-5xl font-extrabold text-brand ring-4 ring-white">
                {user.name[0]}
              </span>
              <h2 className="mt-4 text-2xl font-extrabold">{user.name}</h2>
              <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-lavender px-3 py-1 text-sm text-gray-600">
                {rides ?? 0} safe journey{rides === 1 ? '' : 's'}
              </p>
              <p className="mt-5 flex justify-between rounded-2xl bg-lavender/60 px-4 py-3 text-sm">
                <span className="text-gray-600">Voyago Member</span><b>Since {member}</b>
              </p>
            </div>

          </div>

          {/* Right */}
          <div className="min-w-0 rounded-[2rem] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-extrabold">Personal Information</h2>
                <p className="text-sm text-gray-600">Manage your commuter details and saved addresses</p>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor="name" className="mb-2 block text-sm font-semibold">Full Name</label>
              <input id="name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} readOnly={!editing}
                className={`w-full rounded-full bg-lavender/70 px-5 py-3.5 text-lg outline-none ring-brand ${editing ? 'focus:ring-2' : 'cursor-default text-ink/80'}`} />
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-sm">
                <label className="font-semibold">Registered Mobile Number</label>
              </div>
              {editing ? (
                <div className="space-y-2">
                  <PhoneInput value={form.phone} onChange={(v) => set({ phone: v })} />
                  {phoneChanged && (
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                      placeholder="Current password (required to change your number)"
                      className="w-full rounded-full bg-lavender/70 px-5 py-3 text-sm outline-none ring-brand focus:ring-2" />
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-full bg-lavender/70 px-5 py-3.5">
                  <span className="flex items-center gap-3 text-lg"><Smartphone size={18} className="text-gray-500" /> {fmtPhone(`0${form.phone}`)}</span>
                </div>
              )}
            </div>

            <h3 className="mt-8 font-extrabold">Frequently Visited Safe Locations</h3>
            <div className="mt-3 space-y-4">
              {PLACES.map((p) => (
                <PlaceRow key={p.key} {...p} readOnly={!editing} value={form.places[p.key]}
                  onChange={(v) => set({ places: { ...form.places, [p.key]: v } })} />
              ))}
            </div>

            {msg.text && (
              <p className={`mt-6 rounded-lg p-3 text-sm ${msg.type === 'ok' ? 'bg-mint/40 text-mint-dark' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {editing ? (
                <>
                  <button onClick={save} disabled={!dirty || busy}
                    className="flex items-center gap-2 rounded-full bg-brand px-8 py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
                    <Save size={18} /> {busy ? 'Saving…' : 'Save Changes'}
                  </button>
                  <button onClick={discard} disabled={busy} className="rounded-full bg-lavender px-6 py-4 font-semibold hover:bg-brand-light disabled:opacity-50">Cancel</button>
                </>
              ) : (
                <button onClick={() => { setMsg({ type: '', text: '' }); setEditing(true); }}
                  className="flex items-center gap-2 rounded-full bg-brand px-8 py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark">
                  <Pencil size={18} /> Edit Profile
                </button>
              )}
              <button onClick={() => { logout(); navigate('/', { replace: true }); }} className="ml-auto flex items-center gap-2 font-semibold text-brand hover:underline">
                <LogOut size={18} /> Logout
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-gray-600">
          <p>Your details are used only to run your rides and keep you safe.</p>
          <button onClick={() => setDeleting(true)} className="underline hover:text-red-600">Delete Account &amp; Commuter History</button>
        </div>
      </main>

      {deleting && (
        <div className="fixed inset-0 z-[2000] flex animate-fade-in items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm animate-modal-in rounded-2xl bg-white p-5 shadow-lg">
            <h2 className="text-lg font-extrabold">Delete your account?</h2>
            <p className="mt-2 text-sm text-gray-600">
              This closes your account and removes your saved places. You will no longer be able to log in. Enter your password to confirm.
            </p>
            <input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} placeholder="Password" autoComplete="current-password"
              className="mt-3 w-full rounded-full bg-lavender/70 px-5 py-3 text-sm outline-none ring-brand focus:ring-2" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button onClick={() => { setDeleting(false); setDelPw(''); }} className="rounded-full bg-lavender py-3 text-sm font-semibold">Keep account</button>
              <button onClick={remove} disabled={!delPw || busy} className="rounded-full bg-red-600 py-3 text-sm font-bold text-white disabled:opacity-50">Delete</button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
