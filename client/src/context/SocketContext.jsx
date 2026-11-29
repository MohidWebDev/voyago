import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { API_URL, getToken } from '../api';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user) return;
    const s = io(API_URL || undefined, { auth: { token: getToken() } });
    setSocket(s);
    return () => { s.disconnect(); setSocket(null); };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
}

// Subscribe to socket events; `handlers` is { eventName: fn }
export function useSocketEvents(handlers) {
  const socket = useSocket();
  useEffect(() => {
    if (!socket) return;
    Object.entries(handlers).forEach(([ev, fn]) => socket.on(ev, fn));
    return () => Object.entries(handlers).forEach(([ev, fn]) => socket.off(ev, fn));
  }); // re-bind each render so handlers are never stale
}
