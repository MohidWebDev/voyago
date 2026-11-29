import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Car, Lock, PersonStanding, ShieldCheck, Users } from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import PhoneInput from '../components/PhoneInput';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { GLASS } from '../glass';

// Photo for the side panel: client/public/login-hero.webp (the pink panel is shown if it is missing)
const HERO_URL = '/login-hero.webp';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'driver' ? 'driver' : 'passenger');
  const [digits, setDigits] = useState(''); // the 10 digits after +92
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [heroOk, setHeroOk] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^3\d{9}$/.test(digits)) return setError('Enter a valid mobile number, e.g. 3XX XXXXXXX');
    setBusy(true);
    try {
      const u = await login(`0${digits}`, password, { role, remember });
      navigate(`/${u.role}`, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // Plain function (not a component) so the buttons keep their DOM nodes and can animate
  const tab = (id, Icon, label) => (
    <button type="button" key={id} onClick={() => { setRole(id); setError(''); }} aria-pressed={role === id}
      className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition-colors duration-300 ${role === id ? 'text-brand' : 'text-gray-600 hover:text-brand'}`}>
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 sm:px-8">
        <section className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          {/* Form card */}
          <div className="relative overflow-hidden rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5 sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-light/70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-mint/30 blur-3xl" />

            <form onSubmit={submit} className="relative">
              <h1 className="text-3xl font-extrabold sm:text-4xl">Welcome Back</h1>
              <p className="mt-2 max-w-lg text-sm text-gray-600">
                Log in to your secure Voyago sanctuary. Reserved exclusively for women passengers and
                certified female captains across Pakistan.
              </p>

              <div className="relative mt-6 flex max-w-md gap-1 rounded-full bg-lavender p-1">
                {/* the white pill slides to the selected side */}
                <span aria-hidden="true"
                  className={`absolute bottom-1 left-1 top-1 w-[calc((100%-0.75rem)/2)] rounded-full bg-white shadow-md shadow-brand/10 transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${role === 'driver' ? 'translate-x-[calc(100%+0.25rem)]' : 'translate-x-0'}`} />
                {tab('passenger', PersonStanding, 'Passenger')}
                {tab('driver', Car, 'Captain')}
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <label htmlFor="phone" className="font-semibold">Registered Mobile Number <span className="text-brand">*</span></label>
                </div>
                <PhoneInput value={digits} onChange={setDigits} />
              </div>

              <div className="mt-5">
                <label htmlFor="pw" className="mb-2 block text-sm font-semibold">Voyago Access Key <span className="text-brand">*</span></label>
                <PasswordInput value={password} onChange={setPassword}
                  placeholder="Enter your confidential password" autoComplete="current-password" />
              </div>

              <label className="mt-4 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 accent-brand" />
                Keep device safely trusted (30 days)
              </label>

              {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

              <button disabled={busy}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-4 font-bold text-white shadow-lg shadow-brand/30 hover:bg-brand-dark disabled:opacity-60">
                {busy ? 'Logging in…' : <>Log In <ArrowRight size={18} /></>}
              </button>

              <p className="mt-6 text-center text-sm text-gray-600">
                First time using Voyago?{' '}
                <Link to={`/register?role=${role}`} className="font-bold text-brand underline">
                  Create Account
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
            <div className="group relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-light via-pink-100 to-lavender p-5 shadow-xl shadow-brand/10 lg:min-h-[560px]">
              {heroOk && (
                <>
                  <img src={HERO_URL} alt="Two women greeting each other beside a white car on a quiet street"
                    onError={() => setHeroOk(false)}
                    className="absolute inset-0 h-full w-full object-cover object-[85%_50%] transition-transform duration-[1200ms] ease-out group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-black/35" />
                </>
              )}
              <span className={`relative inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${heroOk ? GLASS + ' text-white' : 'bg-white/90'}`}>
                <BadgeCheck size={14} className={heroOk ? 'text-white' : 'text-brand'} /> 100% Women-Only Platform
              </span>
              {!heroOk && <ShieldCheck className="m-auto text-brand/80" size={110} strokeWidth={1.2} />}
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

        <div className="h-8" />
      </main>

      <SiteFooter />
    </div>
  );
}
