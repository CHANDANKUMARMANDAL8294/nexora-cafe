import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, ADMIN_TOKEN_KEY } from '../lib/api';

const AdminContext = createContext(null);

export function AdminProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getAdminMe();
      setUser(res.user);
    } catch {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (email, password) => {
    const res = await api.adminLogin({ email, password });
    if (res.token) localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.adminLogout();
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setUser(null);
  }, []);

  return (
    <AdminContext.Provider value={{ user, loading, login, logout, checkSession }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}
