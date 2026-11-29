import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BadgeCheck, Car, Eye, EyeOff, Headset, Lock, PersonStanding,
  ShieldCheck, Smartphone, Users,
} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import PkFlag from '../components/PkFlag';
import useStats from '../hooks/useStats';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const stats = useStats();
  const [role, setRole] = useState('passenger');
  const [digits, setDigits] = useState(''); // the 10 digits after +92
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const onPhone = (e) => {
    let d = e.target.value.replace(/\D/g, '');
    if (d.startsWith('0')) d = d.slice(1); // allow typing 03XX...
    setDigits(d.slice(0, 10));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^3\d{9}$/.test(digits)) return setError('Enter a valid mobile number, e.g. 3XX XXXXXXX');
    setBusy(true);
    try {
      const u = await login(`0${digits}`, password, { role, remember });
      navigate(`/${u.role}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shown = digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
  const Tab = ({ id, icon: Icon, label }) => (
    <button type="button" onClick={() => { setRole(id); setError(''); }}
      className={`flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold ${role === id ? 'bg-white text-brand shadow-sm' : 'text-gray-600'}`}>
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2">
            <Link to="/" className="flex items-center gap-1.5 font-medium hover:text-brand">
              <ArrowLeft size={14} /> Back to Home
            </Link>
            <span className="h-1.5 w-1.5 rounded-full bg-brand/30" />
            <span className="font-medium">Secure Sign In</span>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold text-mint-dark">
            <span className="h-2 w-2 rounded-full bg-mint-dark" /> NADRA Verified Shield Active
          </span>
        </div>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          {/* Form card */}
          <div className="relative overflow-hidden rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-light/70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-mint/30 blur-3xl" />

            <form onSubmit={submit} className="relative">
              <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wide text-brand">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-light"><Lock size={18} /></span>
                Safe &amp; Confidential Access
              </div>
              <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Welcome Back</h1>
              <p className="mt-2 max-w-lg text-sm text-gray-600">
                Log in to your secure Voyago sanctuary. Reserved exclusively for women passengers and
                certified female captains across Pakistan.
              </p>

              <div className="mt-6 flex max-w-md gap-1 rounded-full bg-lavender p-1">
                <Tab id="passenger" icon={PersonStanding} label="Passenger" />
                <Tab id="driver" icon={Car} label="Captain" />
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="phone" className="font-semibold">Registered Mobile Number <span className="text-brand">*</span></label>
                  <span className="hidden items-center gap-1 text-xs text-mint-dark sm:flex"><BadgeCheck size={14} /> NADRA Linked</span>
                </div>
                <div className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-3.5 ring-brand focus-within:ring-2">
                  <PkFlag />
                  <span className="font-semibold">+92</span>
                  <input id="phone" inputMode="numeric" autoComplete="tel-national" placeholder="3XX XXXXXXX"
                    value={shown} onChange={onPhone} required
                    className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
                  <Smartphone size={18} className="text-gray-400" />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="pw" className="mb-2 block text-sm font-semibold">Voyago Access Key <span className="text-brand">*</span></label>
                <div className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-3.5 ring-brand focus-within:ring-2">
                  <Lock size={18} className="text-gray-400" />
                  <input id="pw" type={showPw ? 'text' : 'password'} autoComplete="current-password"
                    placeholder="Enter your confidential password" value={password}
                    onChange={(e) => setPassword(e.target.value)} required
                    className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
                  <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="text-gray-500 hover:text-brand">
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <label className="mt-4 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-brand" />
                Keep device safely trusted (30 days)
              </label>

              {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

              <button disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-60">
                {busy ? 'Logging in…' : <>Log In Securely <ArrowRight size={18} /></>}
              </button>

              <p className="mt-6 text-center text-sm text-gray-600">
                First time using Voyago?{' '}
                <Link to={`/register?role=${role}`} className="font-bold text-brand underline">
                  Create your Woman-Verified Profile
                </Link>
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full bg-lavender/60 px-4 py-3 text-xs text-gray-600">
                <span className="flex items-center gap-1.5"><Lock size={13} className="text-brand" /> 256-bit Encrypted Session</span>
                <span className="flex items-center gap-1.5"><Users size={13} className="text-brand" /> Exclusive Female Drivers &amp; Riders</span>
              </div>
            </form>
          </div>

          {/* Side panel */}
          <aside className="space-y-4">
            <div className="flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-light via-pink-100 to-lavender p-5 shadow-xl shadow-brand/10 lg:min-h-[560px]">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold">
                  <BadgeCheck size={14} className="text-brand" /> 100% Women-Only Platform
                </span>
                <br />
                <span className="inline-flex items-center gap-2 rounded-full bg-mint px-3 py-1 text-xs font-bold text-mint-dark">
                  <span className="h-2 w-2 rounded-full bg-mint-dark" /> Helpline 1099 Active 24/7
                </span>
              </div>
              <ShieldCheck className="mx-auto my-6 text-brand/80" size={110} strokeWidth={1.2} />
              <div className="space-y-3">
                <div className="rounded-2xl bg-white/90 p-4 backdrop-blur">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-brand">Our Sacred Promise</p>
                  <p className="mt-2 text-sm text-gray-700">
                    "Every ride is tracked with live biometric checkpoints and managed by all-women control
                    centers for uncompromised dignity."
                  </p>
                </div>
                <div className="grid grid-cols-2 rounded-2xl bg-brand-dark py-3 text-center text-white">
                  <div>
                    <p className="text-lg font-extrabold">{stats?.ridesCompleted == null ? '–' : stats.ridesCompleted.toLocaleString()}</p>
                    <p className="text-xs text-white/70">Safe Rides</p>
                  </div>
                  <div>
                    <p className="text-lg font-extrabold">{stats?.captainRating == null ? '–' : `${stats.captainRating.toFixed(2)} ★`}</p>
                    <p className="text-xs text-white/70">Trust Score</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-mint text-mint-dark"><Car size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">Drive with Dignity &amp; Respect</p>
                <p className="text-xs text-gray-600">Join Pakistan's highest-earning female captaincy network</p>
              </div>
              <Link to="/register?role=driver"
                className="shrink-0 rounded-full bg-brand-light px-4 py-2 text-sm font-bold text-brand hover:bg-pink-200">
                Learn More
              </Link>
            </div>
          </aside>
        </section>

        <div className="my-6 flex items-center gap-4 rounded-2xl bg-lavender/60 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand"><Headset size={22} /></span>
          <div className="text-sm">
            <p className="font-bold">Need help logging in?</p>
            <p className="text-xs text-gray-600">
              Our female support team is available 24/7 at WhatsApp <b>+92 300 111 1099</b> or Toll-Free <b>1099</b>
            </p>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
