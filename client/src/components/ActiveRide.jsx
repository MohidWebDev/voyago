import { useEffect, useState } from 'react';
import { api } from '../api';
import { useSocketEvents } from '../context/SocketContext';
import FindingDrivers from './FindingDrivers';
import DriverOnTheWay from './DriverOnTheWay';

// Keeps the active ride fresh (sockets + polling) and picks the screen for its status
export default function ActiveRide({ ride, onChange, onBack, onCancelled }) {
  const refresh = () => api(`/rides/${ride._id}`).then((d) => onChange(d.ride)).catch(() => {});

  // Poll as a fallback; sockets handle the instant updates
  useEffect(() => {
    const t = setInterval(refresh, 5000);
    return () => clearInterval(t);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Live captain position: starts from the stored one, then follows socket updates
  const stored = ride.driver?.location?.coordinates;
  const [driverPos, setDriverPos] = useState(null);
  useEffect(() => {
    if (stored && !driverPos) setDriverPos({ lat: stored[1], lng: stored[0] });
  }, [stored?.[0], stored?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  useSocketEvents({
    'ride:updated': refresh,
    'ride:cancelled': refresh,
    'driver:location': (p) => p.rideId === ride._id && setDriverPos({ lat: p.lat, lng: p.lng }),
  });

  if (ride.status === 'requested')
    return <FindingDrivers ride={ride} onChange={onChange} onBack={onBack} onCancelled={onCancelled} />;
  return <DriverOnTheWay ride={ride} driverPos={driverPos} onChange={onChange} />;
}
