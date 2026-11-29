import { useEffect, useState } from 'react';

// Milliseconds left until `expiresAt`, ticking every second
export default function useCountdown(expiresAt, fallbackMs = 5 * 60 * 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, (expiresAt ? new Date(expiresAt).getTime() : now + fallbackMs) - now);
}
