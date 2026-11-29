import { Link, useLocation } from 'react-router-dom';
import { User } from 'lucide-react';
import Logo from './Logo';

// Header shared by the public pages (welcome, login)
export default function SiteHeader() {
  const { pathname } = useLocation();
  const items = [
    { to: '/#journey', label: 'Book a Ride', active: pathname === '/' },
    { to: '/#safety', label: 'Safety & Verification' },
    { to: '/login', label: 'Login', active: pathname === '/login' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-brand/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/"><Logo /></Link>
        <nav className="hidden gap-1 rounded-full bg-lavender/70 p-1 text-sm font-medium md:flex">
          {items.map((n) => (
            <Link key={n.to} to={n.to}
              className={`rounded-full px-4 py-2 ${n.active ? 'bg-white text-brand shadow-sm' : 'text-gray-700 hover:text-brand'}`}>
              {n.label}
            </Link>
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
  );
}
