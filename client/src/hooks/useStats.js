import { useEffect, useState } from 'react';
import { api } from '../api';

// Public platform numbers: { ridesCompleted, captainRating }. `{}` if the API is unreachable.
export default function useStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api('/stats').then(setStats).catch(() => setStats({}));
  }, []);
  return stats;
}
