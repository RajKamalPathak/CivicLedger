import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem('civicledger_token');
    if (!token) {
      setUser(null);
      setStats(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setStats(data.stats);
    } catch {
      localStorage.removeItem('civicledger_token');
      setUser(null);
      setStats(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
    const handleUnauth = () => {
      setUser(null);
      setStats(null);
    };
    window.addEventListener('civicledger:unauthorized', handleUnauth);
    return () => window.removeEventListener('civicledger:unauthorized', handleUnauth);
  }, [loadMe]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('civicledger_token', data.token);
    setUser(data.user);
    await loadMe();
    return data.user;
  }, [loadMe]);

  const register = useCallback(async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('civicledger_token', data.token);
    setUser(data.user);
    await loadMe();
    return data.user;
  }, [loadMe]);

  const logout = useCallback(() => {
    localStorage.removeItem('civicledger_token');
    setUser(null);
    setStats(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshUser: loadMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
