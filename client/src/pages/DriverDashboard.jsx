import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export default function DriverDashboard() {
  const { user } = useAuth();
  const v = user.vehicle || {};
  return (
    <Layout title="Driver Dashboard">
      <div className="rounded-xl bg-white p-6 shadow">
        <p className="text-lg">Welcome, {user.name} 👋</p>
        <p className="mt-2 text-gray-600 capitalize">
          Vehicle: {v.type} · {v.number}{v.model ? ` · ${v.model}` : ''}
        </p>
        <p className="mt-2 text-gray-500">Ride bidding is coming in Phase 3.</p>
      </div>
    </Layout>
  );
}
