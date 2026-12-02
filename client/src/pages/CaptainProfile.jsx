import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Pencil, Save, Smartphone } from 'lucide-react';
import AppHeader from '../components/AppHeader';
import SiteFooter from '../components/SiteFooter';
import PhoneInput from '../components/PhoneInput';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { VEHICLES as VEH, VEHICLE_IDS } from '../vehicles';

const toDigits = (p) => (p ? p.replace(/^0/, '') : '');
const fmtPhone = (p) => (p ? `+92 ${p.slice(1, 4)} ${p.slice(4)}` : '');
const VEHICLES = VEHICLE_IDS.map((id) => ({ id, label: VEH[id].short, category: VEH[id].name, icon: VEH[id].icon }));

const Section = ({ n, title, sub, action, children }) => (
  <div className="rounded-[2rem] bg-white p-6 shadow-sm sm:p-8">
    <div className="flex items-start gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light font-bold text-brand">{n}</span>
      <div className="min-w-0 flex-1"><h2 className="text-xl font-extrabold">{title}</h2><p className="text-sm text-gray-600">{sub}</p></div>
      {action}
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
  // Each section is read-only until its own Edit button is tapped, and is saved on its own
  const [editP, setEditP] = useState(false);
  const [editV, setEditV] = useState(false);
  const [password, setPassword] = useState('');
  const [msgP, setMsgP] = useState({ type: '', text: '' });
  const [msgV, setMsgV] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState('');

  const seed = (u) => ({
    name: u.name,
    phone: toDigits(u.phone),
    vehicle: { type: u.vehicle?.type || 'car', number: u.vehicle?.number || '', model: u.vehicle?.model || '' },
  });

  useEffect(() => {
    api('/profile').then((d) => { setInfo(d); const s = seed(d.user); setForm(s); setInitial(s); });
  }, []);

  const dirtyP = useMemo(() => form && (form.name !== initial.name || form.phone !== initial.phone), [form, initial]);
  const dirtyV = useMemo(() => form && JSON.stringify(form.vehicle) !== JSON.stringify(initial.vehicle), [form, initial]);
  if (!form) return <div className="min-h-screen"><AppHeader /><p className="p-8">Loading…</p></div>;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setVeh = (patch) => setForm((f) => ({ ...f, vehicle: { ...f.vehicle, ...patch } }));
  const phoneChanged = form.phone !== initial.phone;
  const member = user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '';
  const cat = VEHICLES.find((v) => v.id === form.vehicle.type) || VEHICLES[0];
  const VIcon = cat.icon;
  // Of the rides she accepted, the share she saw through (rides she cancelled count against her)
  const done = info?.completion;
  const rate = done && done.completed + done.cancelled > 0 ? Math.round((done.completed / (done.completed + done.cancelled)) * 100) : null;

  const savePersonal = async () => {
    setMsgP({ type: '', text: '' });
    if (form.name.trim().length < 2) return setMsgP({ type: 'error', text: 'Please enter your name' });
    if (!/^3\d{9}$/.test(form.phone)) return setMsgP({ type: 'error', text: 'Enter a valid mobile number' });
    setBusy('p');
    try {
      const body = { name: form.name, phone: `0${form.phone}` };
      if (phoneChanged) body.currentPassword = password;
      const d = await api('/profile', { method: 'PATCH', body });
      await refreshUser();
      const s = seed(d.user);
      setInitial((i) => ({ ...i, name: s.name, phone: s.phone }));
      setForm((f) => ({ ...f, name: s.name, phone: s.phone }));
      setEditP(false); setPassword('');
      setMsgP({ type: 'ok', text: 'Your details have been updated.' });
    } catch (e) {
      setMsgP({ type: 'error', text: e.message });
    } finally { setBusy(''); }
  };

  const saveVehicle = async () => {
    setMsgV({ type: '', text: '' });
    if (!form.vehicle.number.trim()) return setMsgV({ type: 'error', text: 'Enter your vehicle plate number' });
    setBusy('v');
    try {
      const d = await api('/profile', { method: 'PATCH', body: { vehicle: form.vehicle } });
      await refreshUser();
      const s = seed(d.user);
      setInitial((i) => ({ ...i, vehicle: s.vehicle }));
      setForm((f) => ({ ...f, vehicle: s.vehicle }));
      setEditV(false);
      setMsgV({ type: 'ok', text: 'Your vehicle details have been updated.' });
    } catch (e) {
      setMsgV({ type: 'error', text: e.message });
    } finally { setBusy(''); }
  };

  const cancelPersonal = () => { setForm((f) => ({ ...f, name: initial.name, phone: initial.phone })); setEditP(false); setPassword(''); setMsgP({ type: '', text: '' }); };
  const cancelVehicle = () => { setForm((f) => ({ ...f, vehicle: initial.vehicle })); setEditV(false); setMsgV({ type: '', text: '' }); };

  const editBtn = (onClick, label) => (
    <button type="button" onClick={onClick}
      className="flex shrink-0 items-center gap-2 rounded-full bg-brand-light px-4 py-2 text-sm font-bold text-brand hover:bg-pink-200">
      <Pencil size={14} /> {label}
    </button>
  );
  const actions = (save, cancel, dirty, key) => (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <button onClick={save} disabled={!dirty || busy === key}
        className="flex items-center gap-2 rounded-full bg-brand px-7 py-3.5 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-50 disabled:shadow-none">
        <Save size={18} /> {busy === key ? 'Saving…' : 'Save Changes'}
      </button>
      <button onClick={cancel} disabled={busy === key} className="rounded-full bg-lavender px-6 py-3.5 font-semibold hover:bg-brand-light disabled:opacity-50">Cancel</button>
    </div>
  );
  const note = (m) => m.text && (
    <p className={`mt-4 rounded-lg p-3 text-sm ${m.type === 'ok' ? 'bg-mint/40 text-mint-dark' : 'bg-red-50 text-red-700'}`}>{m.text}</p>
  );

  return (
    <div className="min-h-screen">
      <AppHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <div className="mb-6 flex items-center gap-3">
          <div>
            <h1 className="text-3xl font-extrabold sm:text-4xl">Your Profile</h1>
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
                <h2 className="mt-3 text-xl font-extrabold">{user.name}</h2>
                <div className="mt-4 grid grid-cols-2 divide-x rounded-2xl bg-lavender/60 py-3">
                  <div><p className="text-2xl font-extrabold">{user.rating ? `★ ${user.rating.toFixed(2)}` : '★ New'}</p>
                    <p className="text-xs text-gray-600">{info.ridesCompleted} completed trip{info.ridesCompleted === 1 ? '' : 's'}</p></div>
                  <div><p className="text-2xl font-extrabold text-mint-dark">{rate != null ? `${rate}%` : '–'}</p>
                    <p className="text-xs text-gray-600">Completion rate</p></div>
                </div>
                <p className="mt-4 flex justify-between rounded-2xl px-2 text-sm">
                  <span className="text-gray-600">Voyago Member</span><b>Since {member}</b>
                </p>
              </div>
            </div>

          </div>

          {/* Right */}
          <div className="min-w-0 space-y-6">
            <Section n="01" title="Personal & Contact Information" sub="Required for identity checks"
              action={!editP && editBtn(() => { setMsgP({ type: '', text: '' }); setEditP(true); }, 'Edit')}>
              <label htmlFor="name" className="mb-2 block text-sm font-semibold">Your Name</label>
              <input id="name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} readOnly={!editP}
                className={`w-full rounded-2xl bg-lavender/70 px-5 py-3.5 outline-none ring-brand ${editP ? 'focus:ring-2' : 'cursor-default text-ink/80'}`} />

              <p className="mb-2 mt-5 text-sm font-semibold">Registered Mobile Number</p>
              {editP ? (
                <div className="space-y-2">
                  <PhoneInput value={form.phone} onChange={(v) => set({ phone: v })} />
                  {phoneChanged && (
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password"
                      placeholder="Current password (required to change your number)"
                      className="w-full rounded-full bg-lavender/70 px-5 py-3 text-sm outline-none ring-brand focus:ring-2" />
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl bg-lavender/70 px-5 py-3.5">
                  <Smartphone size={18} className="text-gray-500" /> {fmtPhone(`0${form.phone}`)}
                </div>
              )}
              {note(msgP)}
              {editP && actions(savePersonal, cancelPersonal, dirtyP, 'p')}
            </Section>

            <Section n="02" title="Registered Vehicle Details" sub="The vehicle passengers will see"
              action={!editV && editBtn(() => { setMsgV({ type: '', text: '' }); setEditV(true); }, 'Edit')}>
              {editV ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
              {note(msgV)}
              {editV && actions(saveVehicle, cancelVehicle, dirtyV, 'v')}
            </Section>

            <div className="flex justify-end">
              <button onClick={() => { logout(); navigate('/', { replace: true }); }} className="flex items-center gap-2 font-semibold text-brand hover:underline">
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
