import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { saasApi, SAAS_TOKEN_KEY } from '../lib/saasApi';

const SaasAuthContext = createContext(null);

export function SaasAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    setLoading(true);
    try {
      const res = await saasApi.me();
      setUser(res.user);
      setTenant(res.tenant);
    } catch {
      localStorage.removeItem(SAAS_TOKEN_KEY);
      setUser(null);
      setTenant(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const setSession = useCallback((token, u, t = null) => {
    if (token) localStorage.setItem(SAAS_TOKEN_KEY, token);
    setUser(u);
    setTenant(t);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await saasApi.login({ email, password });
    setSession(res.token, res.user, res.tenant);
    return res;
  }, [setSession]);

  const logout = useCallback(async () => {
    try {
      await saasApi.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem(SAAS_TOKEN_KEY);
    setUser(null);
    setTenant(null);
  }, []);

  return (
    <SaasAuthContext.Provider value={{ user, tenant, loading, login, logout, setSession, hydrate }}>
      {children}
    </SaasAuthContext.Provider>
  );
}

export function useSaasAuth() {
  const ctx = useContext(SaasAuthContext);
  if (!ctx) throw new Error('useSaasAuth must be used inside SaasAuthProvider');
  return ctx;
}
