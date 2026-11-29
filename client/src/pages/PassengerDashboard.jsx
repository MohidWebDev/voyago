import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export default function PassengerDashboard() {
  const { user } = useAuth();
  return (
    <Layout title="Passenger Dashboard">
      <div className="rounded-xl bg-white p-6 shadow">
        <p className="text-lg">Welcome, {user.name} 👋</p>
        <p className="mt-2 text-gray-500">Ride requests are coming in Phase 2.</p>
      </div>
    </Layout>
  );
}
