import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LogOut, User, UserCog } from 'lucide-react';
import Logo from './Logo';
import Rating from './Rating';
import { useAuth } from '../context/AuthContext';

// Header for signed-in pages (passenger and captain)
export default function AppHeader() {
  const { user, logout, refreshUser } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { refreshUser(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const items = [
    { to: `/${user.role}`, label: user.role === 'driver' ? 'Captain Home' : 'Book a Ride' },
    { to: '/history', label: 'My Rides' },
  ];
  const parts = user.name.trim().split(/\s+/);
  const shortName = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];

  const nav = (cls) => items.map((n) => (
    <Link key={n.to} to={n.to}
      className={`${cls} rounded-full px-4 py-2 ${pathname === n.to ? 'bg-white text-brand shadow-sm' : 'text-gray-700 hover:text-brand'}`}>
      {n.label}
    </Link>
  ));

  return (
    <header className="sticky top-0 z-[1100] border-b border-brand/5 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/"><Logo /></Link>
        <nav className="hidden gap-1 rounded-full bg-lavender/70 p-1 text-sm font-medium md:flex">{nav('')}</nav>
        <div className="flex items-center gap-3">
          <a href="tel:1099"
            className="hidden items-center gap-2 rounded-full bg-mint/60 px-3 py-1.5 text-xs font-bold tracking-wide text-mint-dark sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-mint-dark" /> HELPLINE 1099
          </a>
          <div className="relative" ref={menuRef}>
            <button onClick={() => setOpen(!open)}
              className="flex items-center gap-2 rounded-full bg-lavender/70 py-1 pl-1 pr-3 hover:bg-lavender">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white"><User size={18} /></span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{shortName}</span>
                <Rating value={user.rating} />
              </span>
              <ChevronDown size={14} className="text-gray-500" />
            </button>
            {open && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl bg-white p-1 shadow-lg ring-1 ring-black/5">
                {user.role === 'passenger' && (
                  <Link to="/profile" onClick={() => setOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-lavender">
                    <UserCog size={16} /> My Profile
                  </Link>
                )}
                <button onClick={logout}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                  <LogOut size={16} /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <nav className="flex gap-1 px-4 pb-2 text-sm font-medium md:hidden">{nav('')}</nav>
    </header>
  );
}
