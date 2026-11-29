import { useAuth } from '../context/AuthContext';

export default function Layout({ title, children }) {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between bg-brand px-4 py-3 text-white">
        <span className="text-xl font-bold">Voyago</span>
        <div className="flex items-center gap-3 text-sm">
          <span>{user.name} ({user.role})</span>
          <button onClick={logout} className="rounded bg-white/20 px-3 py-1 hover:bg-white/30">
            Logout
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        <h1 className="mb-4 text-2xl font-semibold">{title}</h1>
        {children}
      </main>
    </div>
  );
}
