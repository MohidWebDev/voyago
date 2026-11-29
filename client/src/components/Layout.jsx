import AppHeader from './AppHeader';
import SiteFooter from './SiteFooter';

// Page shell for signed-in screens
export default function Layout({ title, children }) {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-3xl p-4">
        <h1 className="mb-4 text-2xl font-semibold">{title}</h1>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
