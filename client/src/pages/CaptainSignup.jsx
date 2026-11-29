import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Bike, BadgeCheck, Banknote, Car, CarTaxiFront, Fingerprint, Heart,
  Headset, HelpCircle, IdCard, Lock, ShieldCheck, Hash, CarFront,
} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import PhoneInput from '../components/PhoneInput';
import PasswordInput from '../components/PasswordInput';
import PasswordStrength from '../components/PasswordStrength';
import { useAuth } from '../context/AuthContext';

const VEHICLES = [
  { id: 'bike', label: 'Bike / Scooty', icon: Bike },
  { id: 'rickshaw', label: 'Rickshaw', icon: CarTaxiFront },
  { id: 'car', label: 'Car / Sedan', icon: Car },
];

const WHY = [
  { icon: Banknote, tone: 'bg-mint text-mint-dark', title: 'Direct Daily Earnings & Instant Cashout', text: 'Withdraw your daily earnings instantly via JazzCash, EasyPaisa, or direct local bank transfer without delays.' },
  { icon: Fingerprint, tone: 'bg-brand-light text-brand', title: 'CNIC, License & Biometric Vetting', text: 'Every passenger and captain is verified through government identity records ensuring a secure, trusted circle.' },
  { icon: Headset, tone: 'bg-lavender text-indigo-700', title: '24/7 Command Watch & 1099 Link', text: 'Active telematics and trip deviation monitors backed by our dedicated 24/7 women emergency support cell.' },
];

const field = 'flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-3.5 ring-brand focus-within:ring-2';
const bare = 'min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400';

export default function CaptainSignup() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [digits, setDigits] = useState('');
  const [password, setPassword] = useState('');
  const [vehicleType, setVehicleType] = useState('car');
  const [plate, setPlate] = useState('');
  const [model, setModel] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^3\d{9}$/.test(digits)) return setError('Enter a valid mobile number, e.g. 3001234567');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password))
      return setError('Password must be at least 8 characters with letters and numbers');
    if (!plate.trim()) return setError('Enter your vehicle plate number');
    if (!confirmed) return setError('Please confirm the declaration to continue');
    setBusy(true);
    try {
      const u = await register({
        name: name.trim(), phone: `0${digits}`, password, role: 'driver', femaleConfirmed: true,
        vehicle: { type: vehicleType, number: plate.trim(), model: model.trim() },
      });
      navigate(`/${u.role}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link to="/login?role=driver" className="flex items-center gap-2 font-medium hover:text-brand">
            <ArrowLeft size={16} /> Back to Login
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold uppercase text-mint-dark">
            <ShieldCheck size={14} /> NADRA &amp; Police 15 Integrated Captain Onboarding
          </span>
        </div>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          {/* Form */}
          <div className="min-w-0 rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5 sm:p-10">
            <form onSubmit={submit}>
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-brand">
                <span className="h-2 w-2 rounded-full bg-brand" /> Captain Onboarding
              </span>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl">
                Drive with Voyago <span className="text-brand">• Dignity &amp; Independence</span>
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                100% verified female passenger network in Pakistan with real-time emergency dispatch.
              </p>

              <div className="mt-6">
                <label htmlFor="name" className="mb-2 block text-sm font-semibold">Full Name (As on CNIC)</label>
                <div className={field}>
                  <IdCard size={18} className="text-gray-400" />
                  <input id="name" autoComplete="name" placeholder="e.g. Ayesha Tariq" value={name}
                    onChange={(e) => setName(e.target.value)} required maxLength={60} className={bare} />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="phone" className="mb-2 block text-sm font-semibold">Mobile Number</label>
                <PhoneInput value={digits} onChange={setDigits} placeholder="3001234567" />
              </div>

              <div className="mt-5">
                <label htmlFor="pw" className="mb-2 block text-sm font-semibold">Create Password</label>
                <PasswordInput value={password} onChange={setPassword} autoComplete="new-password"
                  placeholder="At least 8 characters with letters & numbers" />
                <PasswordStrength password={password} />
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold">Vehicle Selection</span>
                  <span className="text-xs font-medium text-brand">Select your vehicle</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {VEHICLES.map(({ id, label, icon: Icon }) => (
                    <button key={id} type="button" onClick={() => setVehicleType(id)}
                      className={`flex flex-col items-center gap-2 rounded-xl px-2 py-4 text-sm font-semibold transition ${vehicleType === id ? 'bg-brand text-white shadow-lg shadow-brand/30' : 'bg-lavender/70 hover:bg-brand-light'}`}>
                      <Icon size={24} /> {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="plate" className="mb-2 block text-sm font-semibold">Vehicle Plate Number</label>
                  <div className={field}>
                    <Hash size={18} className="text-gray-400" />
                    <input id="plate" placeholder="e.g. LEB-24-4589" value={plate} maxLength={20}
                      onChange={(e) => setPlate(e.target.value.toUpperCase())} required className={bare} />
                  </div>
                </div>
                <div>
                  <label htmlFor="model" className="mb-2 block text-sm font-semibold">Make &amp; Model</label>
                  <div className={field}>
                    <CarFront size={18} className="text-gray-400" />
                    <input id="model" placeholder="e.g. Suzuki Alto 2022" value={model} maxLength={40}
                      onChange={(e) => setModel(e.target.value)} className={bare} />
                  </div>
                </div>
              </div>

              <label className="mt-6 flex items-start gap-3 text-sm font-medium">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />
                I confirm I am a female driver holding a valid driving license registering as a Voyago Captain.
              </label>

              {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

              <button disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-60">
                {busy ? 'Submitting…' : <>Submit Captain Application <ArrowRight size={18} /></>}
              </button>

              <p className="mt-5 text-center text-sm text-gray-600">
                Already a registered Captain?{' '}
                <Link to="/login?role=driver" className="font-bold text-brand hover:underline">Log in here</Link>
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-gray-600">
                <span className="flex items-center gap-1.5"><Lock size={13} className="text-mint-dark" /> 256-bit Secure</span>
                <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-mint-dark" /> Confidential &amp; Encrypted Data</span>
              </div>
            </form>
          </div>

          {/* Side */}
          <aside className="min-w-0 space-y-4">
            <div className="flex min-h-[320px] flex-col justify-between rounded-[2rem] bg-gradient-to-br from-brand-light via-pink-100 to-lavender p-5 shadow-xl shadow-brand/10 lg:min-h-[480px]">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold">
                <BadgeCheck size={14} className="text-brand" /> 100% Women-Only Community
              </span>
              <Car className="mx-auto text-brand/80" size={100} strokeWidth={1.2} />
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-mint px-3 py-1 text-xs font-bold text-mint-dark">
                  <span className="h-2 w-2 rounded-full bg-mint-dark" /> Daily Payouts
                </span>
                <p className="mt-3 text-xl font-bold leading-snug">
                  &ldquo;Drive respectfully on your schedule with 100% female passengers and guaranteed security dispatch.&rdquo;
                </p>
              </div>
            </div>

            <div className="rounded-[2rem] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-bold">Why Women Choose to Drive with Voyago</h2>
                <Heart size={20} className="shrink-0 text-brand" />
              </div>
              <div className="space-y-3">
                {WHY.map(({ icon: Icon, tone, title, text }) => (
                  <div key={title} className="flex items-start gap-4 rounded-xl bg-lavender/50 p-4">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon size={20} /></span>
                    <div>
                      <p className="font-bold">{title}</p>
                      <p className="mt-1 text-sm text-gray-600">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lavender/50 px-4 py-3 text-sm">
                <span className="flex items-center gap-2"><HelpCircle size={16} className="text-brand" /> Need vehicle registration help?</span>
                <a href="tel:1099" className="flex items-center gap-1 font-bold text-brand hover:underline">
                  Call Helpline 1099 <ArrowRight size={14} />
                </a>
              </div>
            </div>
          </aside>
        </section>
        <div className="h-10" />
      </main>

      <SiteFooter />
    </div>
  );
}
