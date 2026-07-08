import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('trust-engine-user');
    return raw ? JSON.parse(raw) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('trust-engine-token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('trust-engine-token')));

  useEffect(() => {
    const bootstrap = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        setUser(response.data.data);
        localStorage.setItem('trust-engine-user', JSON.stringify(response.data.data));
      } catch (_error) {
        localStorage.removeItem('trust-engine-token');
        localStorage.removeItem('trust-engine-user');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, [token]);

  const login = (payload) => {
    localStorage.setItem('trust-engine-token', payload.token);
    localStorage.setItem('trust-engine-user', JSON.stringify(payload.user));
    setToken(payload.token);
    setUser(payload.user);
  };

  const logout = () => {
    localStorage.removeItem('trust-engine-token');
    localStorage.removeItem('trust-engine-user');
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      login,
      logout,
      refreshUser: async () => {
        const response = await api.get('/auth/me');
        setUser(response.data.data);
        localStorage.setItem('trust-engine-user', JSON.stringify(response.data.data));
      },
    }),
    [loading, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
