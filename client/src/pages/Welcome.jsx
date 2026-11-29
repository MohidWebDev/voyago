import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CircleCheck, EyeOff, Fingerprint, IdCard, Lock, PersonStanding, Car,
  RadioTower, Route, Shield, ShieldCheck, Smartphone, User, Users,
} from 'lucide-react';
import Logo from '../components/Logo';
import { api } from '../api';

const NAV = [
  { href: '#journey', label: 'Book a Ride' },
  { href: '#safety', label: 'Safety & Verification' },
];

const CHIPS = [
  { icon: Fingerprint, text: 'Biometric & CNIC Vetted' },
  { icon: Shield, text: 'Female-Only In-Cabin' },
  { icon: RadioTower, text: '24/7 Command Watch' },
];

const SAFETY = [
  { icon: IdCard, title: 'NADRA Vetted', text: 'Every captain undergoes biometric verification with national databases and police character clearance.' },
  { icon: Route, title: 'Route Guardian', text: 'Unusual stops or unexpected detours automatically ping our active 24/7 security dispatch room.' },
  { icon: EyeOff, title: 'Hidden Numbers', text: 'All in-app calling and messages are masked. Personal phone numbers remain completely confidential.' },
  { icon: Users, title: 'Trusted Circle', text: 'Automatically shares real-time vehicle GPS status with mother, sisters, or spouse on every ride start.' },
];

function Bullets({ items }) {
  return (
    <ul className="space-y-1.5 text-xs text-gray-700">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-2">
          <CircleCheck size={15} className="shrink-0 text-mint-dark" /> {t}
        </li>
      ))}
    </ul>
  );
}

export default function Welcome() {
  const [stats, setStats] = useState(null);

  // Live numbers from the backend (falls back to dashes if the API is unreachable)
  useEffect(() => {
    api('/stats').then(setStats).catch(() => setStats({}));
  }, []);

  const rides = stats?.ridesCompleted;
  const rating = stats?.captainRating;

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-brand/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Link to="/"><Logo /></Link>
          <nav className="hidden gap-1 rounded-full bg-lavender/70 p-1 text-sm font-medium md:flex">
            {NAV.map((n, i) => (
              <a key={n.href} href={n.href}
                className={`rounded-full px-4 py-2 ${i === 0 ? 'bg-white text-brand shadow-sm' : 'text-gray-700 hover:text-brand'}`}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <a href="tel:1099"
              className="hidden items-center gap-2 rounded-full bg-mint/60 px-3 py-1.5 text-xs font-bold tracking-wide text-mint-dark sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-mint-dark" /> HELPLINE 1099
            </a>
            <Link to="/login" aria-label="Sign in"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-dark">
              <User size={18} />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-8">
        {/* Trust banner */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-mint-dark">
              <ShieldCheck size={18} />
            </span>
            <b>NADRA Verified &amp; 100% Female Drivers</b>
            <span className="hidden text-gray-500 sm:inline">• Active in Lahore, Karachi &amp; Islamabad</span>
          </div>
          <span className="flex items-center gap-1.5 text-xs font-bold text-brand">
            <Shield size={14} /> Women-to-Women Mobility Sanctuary
          </span>
        </div>

        {/* Hero */}
        <section className="grid gap-10 py-10 lg:grid-cols-[1.15fr_0.85fr] lg:py-14">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-brand">
              <Lock size={12} /> Zero strangers. Verified safe haven.
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Every Ride, <em className="font-serif font-bold text-brand">Safe</em> &amp; Dignified.
            </h1>
            <p className="mt-5 max-w-xl text-gray-600">
              Safe, dignified, and comfortable travel — exclusively by women, for women in Pakistan.
              Move freely across town with full peace of mind.
            </p>

            <div className="mt-6 grid gap-2 sm:grid-cols-3">
              {CHIPS.map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center gap-2 rounded-lg bg-white px-3 py-3 text-xs font-medium shadow-sm">
                  <Icon size={16} className="shrink-0 text-brand" /> {text}
                </div>
              ))}
            </div>

            {/* Role choice */}
            <div id="journey" className="mt-10 scroll-mt-24">
              <div className="mb-3 flex items-end justify-between text-xs">
                <h2 className="font-bold uppercase tracking-wide">Choose your journey</h2>
                <span className="text-gray-500">Tap to enter instant access</span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col rounded-3xl bg-white p-6 shadow-lg shadow-brand/5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-light text-brand">
                    <PersonStanding size={24} />
                  </span>
                  <h3 className="mt-5 text-lg font-bold">Continue as Passenger</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Book your daily commute, university lectures, work, or family outings in absolute comfort.
                  </p>
                  <div className="my-4">
                    <Bullets items={['Fixed upfront fares in PKR', 'Verified female captains only', 'Instant family live-tracking link']} />
                  </div>
                  <Link to="/register?role=passenger"
                    className="mt-auto flex items-center justify-center gap-2 rounded-full bg-brand py-3 text-sm font-bold text-white hover:bg-brand-dark">
                    Continue as Passenger <ArrowRight size={16} />
                  </Link>
                </div>

                <div className="flex flex-col rounded-3xl bg-lavender p-6">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint text-mint-dark">
                    <Car size={24} />
                  </span>
                  <h3 className="mt-5 text-lg font-bold">Continue as Captain</h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Drive on your own schedule, earn with dignity, and empower fellow Pakistani women on the move.
                  </p>
                  <div className="my-4">
                    <Bullets items={['100% Female riders verified', 'Daily direct bank / JazzCash payout', 'Flexible hours suited to family life']} />
                  </div>
                  <Link to="/register?role=driver"
                    className="mt-auto flex items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-bold hover:bg-brand-light">
                    Continue as Captain <ArrowRight size={16} />
                  </Link>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-sm shadow-sm">
                <span className="flex items-center gap-2 text-gray-700">
                  <Smartphone size={16} className="text-brand" /> Already have a Voyago account?
                </span>
                <Link to="/login" className="flex items-center gap-1 font-bold text-brand hover:underline">
                  Sign In with Mobile Number <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* Visual + live stats */}
          <aside>
            <div className="relative flex min-h-[320px] flex-col justify-between overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-light via-pink-100 to-lavender p-6 shadow-xl shadow-brand/10 lg:min-h-[480px]">
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">
                <span className="h-2 w-2 rounded-full bg-mint-dark" /> Verified Safe Corridor
              </span>
              <ShieldCheck className="mx-auto text-brand/80" size={120} strokeWidth={1.2} />
              <div className="flex items-center gap-2 rounded-2xl bg-white/80 p-3 text-sm font-semibold backdrop-blur">
                <ShieldCheck size={18} className="text-mint-dark" /> Verified Passenger &amp; Captain Network
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white p-4 text-center shadow-sm">
                <p className="text-2xl font-extrabold text-brand">
                  {rides == null ? '–' : rides.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">Rides safely completed</p>
              </div>
              <div className="rounded-xl bg-white p-4 text-center shadow-sm">
                <p className="text-2xl font-extrabold text-mint-dark">
                  {rating == null ? '–' : <>{rating.toFixed(2)} / 5</>}
                </p>
                <p className="text-xs text-gray-500">Captain trust rating</p>
              </div>
            </div>
          </aside>
        </section>

        {/* Safety */}
        <section id="safety" className="scroll-mt-24 py-12 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-brand">Uncompromising security</p>
          <h2 className="mt-2 text-2xl font-extrabold">Built Around Her Sacred Safety</h2>
          <div className="mt-8 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {SAFETY.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl bg-white p-5 shadow-sm">
                <Icon className="text-mint-dark" size={26} />
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-lavender/60">
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 text-xs text-gray-600 sm:px-8">
          <div className="flex items-start gap-3">
            <ShieldCheck className="shrink-0 text-mint-dark" size={22} />
            <div>
              <p className="font-bold text-ink">100% Women-Driven &amp; Biometrically Verified</p>
              <p>Monitored trips with continuous 24/7 National Emergency Command Link</p>
            </div>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <p>© {new Date().getFullYear()} Voyago Technologies Pakistan. Dedicated to dignity, freedom, and women empowerment.</p>
            <p>Lahore • Karachi • Islamabad • Rawalpindi</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
