import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Car, ChevronDown, History, LogOut, UserCog } from 'lucide-react';
import Logo from './Logo';
import Rating from './Rating';
import useScrolled from '../hooks/useScrolled';
import { useAuth } from '../context/AuthContext';

// Header for signed-in pages (passenger and captain)
export default function AppHeader() {
  const { user, logout, refreshUser } = useAuth();
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { refreshUser(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, []);

  const isDriver = user.role === 'driver';
  const items = [
    { to: `/${user.role}`, label: isDriver ? 'Captain Home' : 'Book a Ride', icon: Car },
    { to: '/history', label: 'My Rides', icon: History },
  ];
  const parts = user.name.trim().split(/\s+/);
  const shortName = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];

  const link = (n, cls) => (
    <Link key={n.to} to={n.to}
      className={`${cls} flex items-center justify-center gap-2 rounded-full px-4 py-2 transition ${pathname === n.to ? 'bg-white text-brand shadow-sm' : 'text-white/90 hover:bg-white/15 hover:text-white'}`}>
      <n.icon size={15} /> {n.label}
    </Link>
  );

  return (
    <header className={`sticky top-0 z-[1100] bg-gradient-to-r from-[#B8123F] via-brand to-[#A8123C] text-white transition-shadow ${scrolled ? 'shadow-xl shadow-brand/40' : 'shadow-md shadow-brand/25'}`}>
      <div className="h-[3px] bg-gradient-to-r from-pink-200 via-white/70 to-mint" />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/" aria-label="Voyago home"><Logo light /></Link>

        <nav className="hidden items-center gap-1 rounded-full bg-white/15 p-1 text-sm font-medium ring-1 ring-white/20 md:flex">
          {items.map((n) => link(n, ''))}
        </nav>

        <div className="flex items-center gap-3">
          <div className="relative" ref={menuRef}>
            <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu"
              className="flex items-center gap-2 rounded-full bg-white/15 py-1 pl-1 pr-3 text-white ring-1 ring-white/20 transition hover:bg-white/25">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-extrabold text-brand shadow-sm">
                {user.name[0].toUpperCase()}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{shortName}</span>
                <Rating value={user.rating} light />
              </span>
              <ChevronDown size={14} className={`text-white/80 transition ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
              <div role="menu" className="absolute right-0 mt-3 w-64 overflow-hidden rounded-2xl bg-white text-ink shadow-xl shadow-brand/20 ring-1 ring-black/5">
                <div className="bg-gradient-to-br from-brand-light to-lavender p-4">
                  <p className="font-extrabold">{user.name}</p>
                  <p className="mt-1 flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-white/80 px-2 py-0.5 font-semibold text-brand">{isDriver ? 'Captain' : 'Passenger'}</span>
                    <Rating value={user.rating} />
                  </p>
                </div>
                <div className="p-1.5 text-sm">
                  <Link to="/profile" role="menuitem" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-lavender"><UserCog size={16} className="text-brand" /> My Profile</Link>
                  <Link to="/history" role="menuitem" className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-lavender"><History size={16} className="text-brand" /> My Rides</Link>
                  <button onClick={logout} role="menuitem" className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-red-600 hover:bg-red-50">
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Phones: the two main pages as a segmented control */}
      <nav className="mx-4 mb-3 grid grid-cols-2 gap-1 rounded-full bg-white/15 p-1 text-sm font-medium ring-1 ring-white/20 md:hidden">
        {items.map((n) => link(n, ''))}
      </nav>
    </header>
  );
}
