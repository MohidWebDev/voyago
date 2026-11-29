import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Rating from './Rating';

export default function Layout({ title, children }) {
  const { user, logout, refreshUser } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => { refreshUser(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tab = (to, label) => (
    <Link to={to} className={`rounded px-3 py-1 ${pathname === to ? 'bg-white/30' : 'hover:bg-white/20'}`}>
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen">
      <header className="bg-brand px-4 py-3 text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <span className="text-xl font-bold">Voyago</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline">{user.name}</span>
            <span className="rounded bg-white/90 px-2 text-gray-800"><Rating value={user.rating} /></span>
            <button onClick={logout} className="rounded bg-white/20 px-3 py-1 hover:bg-white/30">
              Logout
            </button>
          </div>
        </div>
        <nav className="mx-auto mt-2 flex max-w-3xl gap-2 text-sm">
          {tab(`/${user.role}`, user.role === 'driver' ? 'Drive' : 'Book')}
          {tab('/history', 'History')}
        </nav>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        <h1 className="mb-4 text-2xl font-semibold">{title}</h1>
        {children}
      </main>
    </div>
  );
}
