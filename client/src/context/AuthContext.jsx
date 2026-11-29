import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, body, remember = true) => {
    const data = await api(path, { method: 'POST', body });
    setToken(data.token, remember);
    setUser(data.user);
    return data.user;
  };

  const login = (phone, password, { role, remember = true } = {}) =>
    authenticate('/auth/login', { phone, password, role, remember }, remember);
  const register = (form) => authenticate('/auth/register', form);
  const refreshUser = () => api('/auth/me').then((d) => setUser(d.user)).catch(() => {});
  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
