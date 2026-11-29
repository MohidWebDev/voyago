import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BadgeCheck, Fingerprint, Headset, IdCard, Info, Lock, MapPinned,
  ShieldCheck, ShieldPlus,
} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import PhoneInput from '../components/PhoneInput';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';

// 0-4 score: length, mixed case, digit, symbol
function strength(pw) {
  let n = 0;
  if (pw.length >= 8) n++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) n++;
  if (/\d/.test(pw)) n++;
  if (/[^A-Za-z0-9]/.test(pw)) n++;
  return n;
}
const LEVELS = [
  { label: 'Too short', color: 'bg-gray-300', text: 'text-gray-500' },
  { label: 'Weak', color: 'bg-red-500', text: 'text-red-600' },
  { label: 'Fair', color: 'bg-amber-400', text: 'text-amber-600' },
  { label: 'Good', color: 'bg-lime-500', text: 'text-lime-700' },
  { label: 'Strong & Encrypted', color: 'bg-mint-dark', text: 'text-mint-dark' },
];

const FEATURES = [
  { icon: Fingerprint, tone: 'bg-mint text-mint-dark', title: 'CNIC & Biometric Security', text: 'Every captain and passenger is verified to guarantee a strictly women-only ecosystem.' },
  { icon: MapPinned, tone: 'bg-brand-light text-brand', title: 'Instant Family Live-Tracking', text: 'One-tap WhatsApp & SMS live trip sharing with your chosen guardians.' },
  { icon: Headset, tone: 'bg-lavender text-indigo-700', title: '24/7 Female Response Desk', text: 'Real-time trip anomaly detection paired with dedicated female monitoring operators.' },
];

export default function PassengerSignup() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [digits, setDigits] = useState('');
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const score = password ? Math.max(strength(password), 1) : 0;
  const level = password.length < 8 ? LEVELS[password ? 1 : 0] : LEVELS[score];
  const bars = password.length < 8 ? (password ? 1 : 0) : score;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^3\d{9}$/.test(digits)) return setError('Enter a valid mobile number, e.g. 3001234567');
    if (password.length < 8) return setError('Password must be at least 8 characters');
    if (!confirmed) return setError('Please confirm that you are a woman to continue');
    setBusy(true);
    try {
      const u = await register({
        name: name.trim(), phone: `0${digits}`, password, role: 'passenger', femaleConfirmed: true,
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
          <Link to="/login" className="flex items-center gap-2 font-medium hover:text-brand">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-brand"><ArrowLeft size={16} /></span>
            Back to Login
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full bg-mint/60 px-3 py-1 text-xs font-semibold text-mint-dark">
            <ShieldCheck size={14} /> NADRA &amp; Police 15 Integrated
          </span>
        </div>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          {/* Form */}
          <div className="min-w-0 rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5 sm:p-10">
            <form onSubmit={submit}>
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-brand">
                <span className="h-2 w-2 rounded-full bg-brand" /> Passenger Signup
              </span>
              <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Join Voyago&apos;s Secure Network</h1>
              <p className="mt-2 text-sm text-gray-600">Dignified, 100% women-driven urban mobility in Pakistan.</p>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="name" className="font-semibold">Full Name</label>
                  <span className="text-xs text-gray-500">As on CNIC</span>
                </div>
                <div className="flex items-center gap-3 rounded-full bg-lavender/70 px-5 py-3.5 ring-brand focus-within:ring-2">
                  <IdCard size={18} className="text-gray-400" />
                  <input id="name" autoComplete="name" placeholder="e.g. Fatima Zahra" value={name}
                    onChange={(e) => setName(e.target.value)} required maxLength={60}
                    className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-gray-400" />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="phone" className="mb-2 block text-sm font-semibold">Mobile Number</label>
                <PhoneInput value={digits} onChange={setDigits} placeholder="3001234567" />
                <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-600">
                  <Info size={13} className="text-mint-dark" /> Must be registered under your own CNIC for female verification matching.
                </p>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="pw" className="font-semibold">Create Password</label>
                  <span className="text-xs text-gray-500">Min. 8 characters</span>
                </div>
                <PasswordInput value={password} onChange={setPassword} autoComplete="new-password"
                  placeholder="Create a strong password" />
                <div className="mt-3 flex items-center gap-3">
                  <div className="grid flex-1 grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={`h-1.5 rounded-full ${i <= bars ? level.color : 'bg-gray-200'}`} />
                    ))}
                  </div>
                  {password && <span className={`text-xs font-semibold ${level.text}`}>{level.label}</span>}
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-lavender/60 p-4">
                <label className="flex items-start gap-3 text-sm font-medium">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-brand" />
                  I confirm I am a female passenger registering for Voyago
                </label>
                <p className="ml-8 mt-1 text-xs text-gray-500">
                  By registering, you agree to our Safety Charter and Terms of Service.
                </p>
              </div>

              {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

              <button disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-60">
                {busy ? 'Creating account…' : <>Create Passenger Account <ArrowRight size={18} /></>}
              </button>

              <p className="mt-5 text-center text-sm text-gray-600">
                Already have an account? <Link to="/login" className="font-bold text-brand hover:underline">Log in here</Link>
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lavender/60 px-4 py-3 text-xs text-gray-600">
                <span className="flex items-center gap-1.5"><Lock size={13} className="text-brand" /> 256-bit End-to-End Encryption</span>
                <span className="flex items-center gap-1.5"><ShieldPlus size={13} className="text-brand" /> Safe &amp; Confidential Access</span>
              </div>
            </form>
          </div>

          {/* Side */}
          <aside className="min-w-0 space-y-3">
            <div className="flex min-h-[320px] flex-col justify-between rounded-[2rem] bg-gradient-to-br from-brand-light via-pink-100 to-lavender p-5 shadow-xl shadow-brand/10 lg:min-h-[420px]">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold">
                <BadgeCheck size={14} className="text-brand" /> 100% Women-Only Community
              </span>
              <ShieldCheck className="mx-auto text-brand/80" size={100} strokeWidth={1.2} />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-brand">A Dignified Circle of Trust</p>
                <p className="mt-2 text-xl font-bold leading-snug">
                  &quot;Travel freely, safely, and without compromise across every neighborhood.&quot;
                </p>
              </div>
            </div>

            {FEATURES.map(({ icon: Icon, tone, title, text }) => (
              <div key={title} className="flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon size={20} /></span>
                <div>
                  <p className="font-bold">{title}</p>
                  <p className="mt-1 text-sm text-gray-600">{text}</p>
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-lavender/60 px-4 py-3 text-sm">
              <span className="flex items-center gap-2"><Headset size={16} className="text-mint-dark" /> Need registration support?</span>
              <a href="tel:1099" className="font-bold text-brand hover:underline">Call Helpline 1099</a>
            </div>
          </aside>
        </section>
        <div className="h-10" />
      </main>

      <SiteFooter />
    </div>
  );
}
