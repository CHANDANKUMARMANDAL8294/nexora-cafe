import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, CUSTOMER_TOKEN_KEY } from '../lib/api';

const CustomerContext = createContext(null);

export function CustomerProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const campRes = await api.getCampaign();
      setCampaign(campRes.campaign);
    } catch {
      // Fallback visual segments if server is temporarily waking up
      setCampaign({
        enabled: true,
        title: 'Spin & Win Your Coffee Reward',
        maxDiscount: 10,
        segments: [0, 2, 3, 5, 7, 10].map((d) => ({ discount: d, label: `${d}% OFF` })),
        couponExpiryDays: 14,
        minPurchaseAmount: 299,
      });
    }

    try {
      const meRes = await api.getMeCustomer();
      setCustomer(meRes.customer);
    } catch {
      localStorage.removeItem(CUSTOMER_TOKEN_KEY);
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, [loadInitial]);

  const setCustomerSession = useCallback((token, customerData) => {
    if (token) localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
    setCustomer(customerData);
  }, []);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await api.getMeCustomer();
      setCustomer(res.customer);
      return res.customer;
    } catch {
      return null;
    }
  }, []);

  const clearCustomerSession = useCallback(() => {
    localStorage.removeItem(CUSTOMER_TOKEN_KEY);
    setCustomer(null);
  }, []);

  return (
    <CustomerContext.Provider
      value={{
        customer,
        campaign,
        loading,
        setCustomer,
        setCustomerSession,
        refreshCustomer,
        clearCustomerSession,
        reloadAll: loadInitial,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const ctx = useContext(CustomerContext);
  if (!ctx) throw new Error('useCustomer must be used inside CustomerProvider');
  return ctx;
}
