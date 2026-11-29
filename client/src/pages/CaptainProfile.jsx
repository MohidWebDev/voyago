import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bike, Car, CarTaxiFront, Headset, LogOut, Pencil, Save, Smartphone } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import PhoneInput from '../components/PhoneInput';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

const toDigits = (p) => (p ? p.replace(/^0/, '') : '');
const fmtPhone = (p) => (p ? `+92 ${p.slice(1, 4)} ${p.slice(4)}` : '');
const VEHICLES = [
  { id: 'bike', label: 'Bike / Scooty', category: 'Pink Scooty', icon: Bike },
  { id: 'rickshaw', label: 'Rickshaw', category: 'Rickshaw', icon: CarTaxiFront },
  { id: 'car', label: 'Car / Sedan', category: 'Comfort Car', icon: Car },
];

const Section = ({ n, title, sub, children }) => (
  <div className="rounded-[2rem] bg-white p-6 shadow-sm sm:p-8">
    <div className="flex items-start gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light font-bold text-brand">{n}</span>
      <div><h2 className="text-xl font-extrabold">{title}</h2><p className="text-sm text-gray-600">{sub}</p></div>
    </div>
    <div className="mt-5">{children}</div>
  </div>
);

export default function CaptainProfile() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState(null);
  const [initial, setInitial] = useState(null);
  const [phoneEdit, setPhoneEdit] = useState(false);
  const [vehEdit, setVehEdit] = useState(false);
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const seed = (u) => ({
    name: u.name,
    phone: toDigits(u.phone),
    vehicle: { type: u.vehicle?.type || 'car', number: u.vehicle?.number || '', model: u.vehicle?.model || '' },
  });

  useEffect(() => {
    api('/profile').then((d) => { setInfo(d); const s = seed(d.user); setForm(s); setInitial(s); });
  }, []);

  const dirty = useMemo(() => form && JSON.stringify(form) !== JSON.stringify(initial), [form, initial]);
  if (!form) return <div className="min-h-screen"><AppHeader /><p className="p-8">Loading…</p></div>;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setVeh = (patch) => setForm((f) => ({ ...f, vehicle: { ...f.vehicle, ...patch } }));
  const phoneChanged = form.phone !== initial.phone;
  const member = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '';
  const cat = VEHICLES.find((v) => v.id === form.vehicle.type);
  const VIcon = cat.icon;
  const rate = info?.offers?.decided ? Math.round((info.offers.accepted / info.offers.decided) * 100) : null;

  const save = async () => {
    setMsg({ type: '', text: '' });
    if (form.name.trim().length < 2) return setMsg({ type: 'error', text: 'Please enter your full name' });
    if (!/^3\d{9}$/.test(form.phone)) return setMsg({ type: 'error', text: 'Enter a valid mobile number' });
    if (!form.vehicle.number.trim()) return setMsg({ type: 'error', text: 'Enter your vehicle plate number' });
    setBusy(true);
    try {
      const body = { name: form.name, phone: `0${form.phone}`, vehicle: form.vehicle };
      if (phoneChanged) body.currentPassword = password;
      const d = await api('/profile', { method: 'PATCH', body });
      await refreshUser();
      const s = seed(d.user);
      setForm(s); setInitial(s); setPhoneEdit(false); setVehEdit(false); setPassword('');
      setMsg({ type: 'ok', text: 'Your profile has been updated.' });
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally { setBusy(false); }
  };

  const discard = () => { setForm(initial); setPhoneEdit(false); setVehEdit(false); setPassword(''); setMsg({ type: '', text: '' }); };

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <div className="mb-6 flex items-center gap-3">
          <button onClick={() => navigate(-1)} aria-label="Go back"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm hover:bg-brand-light"><ArrowLeft size={18} /></button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide"><span className="text-brand">Captain Portal</span> › Profile Settings</p>
            <h1 className="text-3xl font-extrabold sm:text-4xl">Captain Profile</h1>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)]">
          {/* Left */}
          <div className="min-w-0 space-y-4">
            <div className="overflow-hidden rounded-[2rem] bg-white shadow-sm">
              <div className="h-24 bg-gradient-to-r from-brand-light to-lavender" />
              <div className="-mt-14 px-6 pb-6 text-center">
                <span className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-brand-light text-5xl font-extrabold text-brand ring-4 ring-white">
                  {user.name[0]}
                </span>
                <h2 className="mt-3 text-xl font-extrabold">Capt. {user.name}</h2>
                <div className="mt-4 grid grid-cols-2 divide-x rounded-2xl bg-lavender/60 py-3">
                  <div><p className="text-2xl font-extrabold">{user.rating ? `★ ${user.rating.toFixed(2)}` : '★ New'}</p>
                    <p className="text-xs text-gray-600">{info.ridesCompleted} completed trip{info.ridesCompleted === 1 ? '' : 's'}</p></div>
                  <div><p className="text-2xl font-extrabold text-mint-dark">{rate != null ? `${rate}%` : '–'}</p>
                    <p className="text-xs text-gray-600">Offers accepted</p></div>
                </div>
                <p className="mt-4 flex justify-between rounded-2xl px-2 text-sm">
                  <span className="text-gray-600">Voyago Member</span><b>Since {member}</b>
                </p>
              </div>
            </div>

            <div className="rounded-[2rem] bg-white p-5 shadow-sm">
              <p className="flex items-center gap-2 text-lg font-extrabold text-brand"><Headset size={18} /> Captain Welfare &amp; Support</p>
              <a href="tel:1099" className="mt-3 block rounded-2xl bg-brand-light/50 p-4">
                <span className="flex items-center justify-between text-sm font-bold">Direct 24/7 Helpline <span className="text-brand">DIAL 1099</span></span>
                <span className="mt-1 block text-xs text-gray-600">Instant line to our women&apos;s safety helpline, any time of day.</span>
              </a>
            </div>
          </div>

          {/* Right */}
          <div className="min-w-0 space-y-6">
            <Section n="01" title="Personal & Contact Information" sub="Required for identity checks">
              <label htmlFor="name" className="mb-2 flex items-center justify-between text-sm font-semibold">Captain Legal Name <Pencil size={13} className="text-gray-400" /></label>
              <input id="name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={60}
                className="w-full rounded-2xl bg-lavender/70 px-5 py-3.5 outline-none ring-brand focus:ring-2" />

              <p className="mb-2 mt-5 text-sm font-semibold">Registered Mobile Number</p>
              {phoneEdit ? (
                <div className="space-y-2">
                  <PhoneInput value={form.phone} onChange={(v) => set({ phone: v })} />
                  {phoneChanged && (
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                      placeholder="Current password (required to change your number)"
                      className="w-full rounded-full bg-lavender/70 px-5 py-3 text-sm outline-none ring-brand focus:ring-2" />
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-lavender/70 px-5 py-3.5">
                  <span className="flex items-center gap-3"><Smartphone size={18} className="text-gray-500" /> {fmtPhone(`0${form.phone}`)}</span>
                  <button type="button" onClick={() => setPhoneEdit(true)} className="rounded-full bg-brand-light px-4 py-1.5 text-xs font-bold text-brand hover:bg-pink-200">Update</button>
                </div>
              )}
            </Section>

            <Section n="02" title="Registered Vehicle Details" sub="The vehicle passengers will see">
              {vehEdit ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {VEHICLES.map(({ id, label, icon: Icon }) => (
                      <button key={id} type="button" onClick={() => setVeh({ type: id })}
                        className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-xs font-semibold ${form.vehicle.type === id ? 'bg-brand text-white' : 'bg-lavender/70 hover:bg-brand-light'}`}>
                        <Icon size={20} /> {label}
                      </button>
                    ))}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={form.vehicle.number} onChange={(e) => setVeh({ number: e.target.value.toUpperCase() })} maxLength={20}
                      placeholder="Plate number (e.g. LEB-24-4589)" aria-label="Plate number"
                      className="rounded-2xl bg-lavender/70 px-5 py-3 outline-none ring-brand focus:ring-2" />
                    <input value={form.vehicle.model} onChange={(e) => setVeh({ model: e.target.value })} maxLength={40}
                      placeholder="Make & model (e.g. Suzuki Alto 2022)" aria-label="Make and model"
                      className="rounded-2xl bg-lavender/70 px-5 py-3 outline-none ring-brand focus:ring-2" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-lavender/70 p-4">
                  <div className="flex items-center gap-4">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-brand"><VIcon size={28} /></span>
                    <div>
                      <p className="text-xl font-extrabold">{form.vehicle.model || cat.label}</p>
                      <p className="text-sm text-brand">Category: {cat.category}</p>
                    </div>
                  </div>
                  <span className="rounded-xl bg-white px-4 py-2 font-mono text-2xl font-extrabold tracking-wider shadow-sm">{form.vehicle.number}</span>
                </div>
              )}
              <button type="button" onClick={() => setVehEdit(!vehEdit)} className="mt-4 flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
                <Pencil size={14} /> {vehEdit ? 'Done editing' : 'Manage Vehicle'}
              </button>
            </Section>

            {msg.text && (
              <p className={`rounded-lg p-3 text-sm ${msg.type === 'ok' ? 'bg-mint/40 text-mint-dark' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 rounded-[2rem] bg-white p-5 shadow-sm">
              <button onClick={save} disabled={!dirty || busy}
                className="flex items-center gap-2 rounded-full bg-brand px-8 py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
                <Save size={18} /> {busy ? 'Saving…' : 'Save Changes'}
              </button>
              <button onClick={discard} disabled={!dirty} className="rounded-full bg-lavender px-6 py-4 font-semibold hover:bg-brand-light disabled:opacity-50">Discard</button>
              <button onClick={() => { logout(); navigate('/'); }} className="ml-auto flex items-center gap-2 font-semibold text-brand hover:underline">
                <LogOut size={18} /> Logout
              </button>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
