import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import RoleSwitch from '../components/RoleSwitch';
import { PassengerForm, PassengerSide } from './PassengerSignup';
import { CaptainForm, CaptainSide } from './CaptainSignup';
import { useAuth } from '../context/AuthContext';

// One sign-up page for both roles. The switch changes the form in place;
// the URL is updated without adding browser-history entries.
export default function Signup() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'driver' ? 'driver' : 'passenger');

  if (user) return <Navigate to={`/${user.role}`} replace />;

  const change = (r) => {
    setRole(r);
    setParams(r === 'driver' ? { role: 'driver' } : {}, { replace: true });
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 sm:px-8">
        <section className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="min-w-0 rounded-[2rem] bg-white p-6 shadow-xl shadow-brand/5 sm:p-10">
            <RoleSwitch value={role} onChange={change} />
            <div key={role} className="mt-6 animate-fade-in">
              {role === 'driver' ? <CaptainForm /> : <PassengerForm />}
            </div>
          </div>

          <aside key={role} className="min-w-0 animate-fade-in space-y-3">
            {role === 'driver' ? <CaptainSide /> : <PassengerSide />}
          </aside>
        </section>
        <div className="h-10" />
      </main>

      <SiteFooter />
    </div>
  );
}
