import PassengerHistory from './PassengerHistory';
import DriverHistory from './DriverHistory';
import { useAuth } from '../context/AuthContext';

// Passengers and captains each have their own history layout
export default function History() {
  const { user } = useAuth();
  return user.role === 'driver' ? <DriverHistory /> : <PassengerHistory />;
}
