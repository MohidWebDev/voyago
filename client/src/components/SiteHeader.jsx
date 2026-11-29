import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Car, LogIn, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import Logo from './Logo';
import useScrolled from '../hooks/useScrolled';

// Header shared by the public pages (welcome, login, sign-up)
export default function SiteHeader() {
  const { pathname, hash } = useLocation();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname, hash]);

  const items = [
    { to: '/#journey', label: 'Book a Ride', icon: Car, active: pathname === '/' && hash !== '#safety' },
    { to: '/#safety', label: 'Safety & Verification', icon: ShieldCheck, active: pathname === '/' && hash === '#safety' },
  ];
  const onLogin = pathname === '/login';

  return (
    <header className={`sticky top-0 z-[1100] bg-gradient-to-r from-[#B8123F] via-brand to-[#A8123C] text-white transition-shadow ${scrolled ? 'shadow-xl shadow-brand/40' : 'shadow-md shadow-brand/25'}`}>
      <div className="h-[3px] bg-gradient-to-r from-pink-200 via-white/70 to-mint" />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/" aria-label="Voyago home"><Logo light /></Link>

        <nav className="hidden items-center gap-1 rounded-full bg-white/15 p-1 text-sm font-medium ring-1 ring-white/20 md:flex">
          {items.map(({ to, label, icon: Icon, active }) => (
            <Link key={to} to={to}
              className={`flex items-center gap-2 rounded-full px-4 py-2 transition ${active ? 'bg-white text-brand shadow-sm' : 'text-white/90 hover:bg-white/15 hover:text-white'}`}>
              <Icon size={15} /> {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/login"
            className={`hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition sm:inline-flex ${onLogin ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/15 hover:text-white'}`}>
            <LogIn size={16} /> Log in
          </Link>
          <Link to="/register"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow-md shadow-black/10 transition hover:bg-brand-light hover:shadow-lg sm:px-5">
            <Sparkles size={15} className="hidden sm:block" /> Get Started
          </Link>
          <button onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 md:hidden">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-white/15 bg-[#A8123C] px-4 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="space-y-1">
            {items.map(({ to, label, icon: Icon, active }) => (
              <Link key={to} to={to}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 font-medium ${active ? 'bg-white text-brand' : 'text-white hover:bg-white/10'}`}>
                <Icon size={18} /> {label}
              </Link>
            ))}
            <Link to="/login" className={`flex items-center gap-3 rounded-2xl px-4 py-3 font-medium sm:hidden ${onLogin ? 'bg-white text-brand' : 'text-white hover:bg-white/10'}`}>
              <LogIn size={18} /> Log in
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
