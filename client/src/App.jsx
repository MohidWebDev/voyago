import { Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollEffects from './components/ScrollEffects';
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import CaptainSignup from './pages/CaptainSignup';
import PassengerSignup from './pages/PassengerSignup';
import PassengerDashboard from './pages/PassengerDashboard';
import TrackRide from './pages/TrackRide';
import PassengerProfile from './pages/PassengerProfile';
import CaptainProfile from './pages/CaptainProfile';
import History from './pages/History';
import DriverDashboard from './pages/DriverDashboard';

// Each role has its own sign-up screen, chosen by ?role=
function SignupRoute() {
  const [params] = useSearchParams();
  return params.get('role') === 'driver' ? <CaptainSignup /> : <PassengerSignup />;
}

function ProfileRoute() {
  const { user } = useAuth();
  return user.role === 'driver' ? <CaptainProfile /> : <PassengerProfile />;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to={`/${user.role}`} replace /> : <Welcome />;
}

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
      {/* soft fade whenever the page changes */}
      <div key={pathname} className="animate-fade-in">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<SignupRoute />} />
          <Route path="/passenger" element={<ProtectedRoute role="passenger"><PassengerDashboard /></ProtectedRoute>} />
          <Route path="/driver" element={<ProtectedRoute role="driver"><DriverDashboard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><ProfileRoute /></ProtectedRoute>} />
          <Route path="/track/:token" element={<TrackRide />} />
          <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <ScrollEffects />
    </>
  );
}
