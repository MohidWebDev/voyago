import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Car, LogIn, Menu, ShieldCheck, X } from 'lucide-react';
import Logo from './Logo';
import useScrolled from '../hooks/useScrolled';
import useSectionNav from '../hooks/useSectionNav';

// Header shared by the public pages (welcome, login, sign-up)
export default function SiteHeader() {
  const { pathname } = useLocation();
  const scrolled = useScrolled();
  const { goTo, goHome } = useSectionNav();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState('journey'); // which welcome-page section is on screen
  useEffect(() => setOpen(false), [pathname]);

  // Scroll-spy: highlight the nav item of the section being read (welcome page only)
  useEffect(() => {
    if (pathname !== '/') return undefined;
    const update = () => {
      const safety = document.getElementById('safety');
      const top = safety ? safety.getBoundingClientRect().top : Infinity;
      setSection(top < window.innerHeight * 0.5 ? 'safety' : 'journey');
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [pathname]);

  const items = [
    { id: 'journey', label: 'Book a Ride', icon: Car, active: pathname === '/' && section === 'journey' },
    { id: 'safety', label: 'Safety & Verification', icon: ShieldCheck, active: pathname === '/' && section === 'safety' },
  ];
  // Sliding white pill behind the active nav item (moves and resizes to fit the item)
  const navRef = useRef(null);
  const itemRefs = useRef({});
  const activeId = items.find((i) => i.active)?.id;
  const [pill, setPill] = useState({ left: 0, width: 0, visible: false });
  const [pillReady, setPillReady] = useState(false); // no animation for the very first placement

  useLayoutEffect(() => {
    const measure = () => {
      const el = itemRefs.current[activeId];
      if (!el) setPill((p) => ({ ...p, visible: false }));
      else setPill({ left: el.offsetLeft, width: el.offsetWidth, visible: true });
    };
    measure();
    const ro = new ResizeObserver(measure); // fonts loading or the window resizing change the item widths
    if (navRef.current) ro.observe(navRef.current);
    return () => ro.disconnect();
  }, [activeId]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setPillReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Plain links (so "open in new tab" still works) that scroll smoothly instead of changing the URL
  const sectionLink = (id) => (e) => { e.preventDefault(); goTo(id); };
  const onLogin = pathname === '/login';

  return (
    <header className={`sticky top-0 z-[1100] bg-gradient-to-r from-[#B8123F] via-brand to-[#A8123C] text-white transition-shadow ${scrolled ? 'shadow-xl shadow-brand/40' : 'shadow-md shadow-brand/25'}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link to="/" onClick={goHome} aria-label="Voyago home"><Logo light /></Link>

        <nav ref={navRef} className="relative hidden items-center gap-1 rounded-full bg-white/15 p-1 text-sm font-medium ring-1 ring-white/20 md:flex">
          <span aria-hidden="true"
            className={`absolute bottom-1 left-0 top-1 rounded-full bg-white shadow-sm ${pillReady ? 'transition-[transform,width,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]' : ''} ${pill.visible ? 'opacity-100' : 'opacity-0'}`}
            style={{ width: pill.width, transform: `translateX(${pill.left}px)` }} />
          {items.map(({ id, label, icon: Icon, active }) => (
            <Link key={id} to="/" onClick={sectionLink(id)} ref={(el) => { itemRefs.current[id] = el; }}
              className={`relative z-10 flex items-center gap-2 rounded-full px-4 py-2 transition-colors duration-300 ${active ? 'text-brand' : 'text-white/90 hover:bg-white/15 hover:text-white'}`}>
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
            Get Started
          </Link>
          <button onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 md:hidden">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="animate-slide-down border-t border-white/15 bg-[#A8123C] px-4 pb-5 pt-3 shadow-lg md:hidden">
          <nav className="space-y-1">
            {items.map(({ id, label, icon: Icon, active }) => (
              <Link key={id} to="/" onClick={sectionLink(id)}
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
