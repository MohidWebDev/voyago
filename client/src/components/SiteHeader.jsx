import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Car, LogIn, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import Logo from './Logo';
import HelplineChip from './HelplineChip';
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
    <header className={`sticky top-0 z-[1100] bg-white/80 backdrop-blur-xl transition-shadow ${scrolled ? 'shadow-[0_10px_30px_-14px_rgba(208,26,77,0.35)]' : 'shadow-none'}`}>
      <div className="h-[3px] bg-gradient-to-r from-brand via-pink-400 to-mint" />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/" aria-label="Voyago home"><Logo /></Link>

        <nav className="hidden items-center gap-1 rounded-full bg-lavender/70 p-1 text-sm font-medium ring-1 ring-brand/5 md:flex">
          {items.map(({ to, label, icon: Icon, active }) => (
            <Link key={to} to={to}
              className={`flex items-center gap-2 rounded-full px-4 py-2 transition ${active ? 'bg-white text-brand shadow-sm' : 'text-gray-700 hover:bg-white/60 hover:text-brand'}`}>
              <Icon size={15} /> {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <HelplineChip className="hidden lg:inline-flex" />
          <Link to="/login"
            className={`hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition sm:inline-flex ${onLogin ? 'bg-brand-light text-brand' : 'text-gray-700 hover:bg-lavender hover:text-brand'}`}>
            <LogIn size={16} /> Log in
          </Link>
          <Link to="/register"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-brand to-[#A8123C] px-4 py-2 text-sm font-bold text-white shadow-md shadow-brand/30 transition hover:shadow-lg hover:shadow-brand/40 hover:brightness-105 sm:px-5">
            <Sparkles size={15} className="hidden sm:block" /> Get Started
          </Link>
          <button onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-lavender/80 text-gray-700 hover:bg-brand-light hover:text-brand md:hidden">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-brand/10 bg-white/95 px-4 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="space-y-1">
            {items.map(({ to, label, icon: Icon, active }) => (
              <Link key={to} to={to}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 font-medium ${active ? 'bg-brand-light text-brand' : 'hover:bg-lavender'}`}>
                <Icon size={18} /> {label}
              </Link>
            ))}
            <Link to="/login" className={`flex items-center gap-3 rounded-2xl px-4 py-3 font-medium sm:hidden ${onLogin ? 'bg-brand-light text-brand' : 'hover:bg-lavender'}`}>
              <LogIn size={18} /> Log in
            </Link>
          </nav>
          <HelplineChip className="mt-3 flex w-fit" />
        </div>
      )}
    </header>
  );
}
