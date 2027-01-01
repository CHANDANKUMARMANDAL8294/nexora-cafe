const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const CUSTOMER_TOKEN_KEY = 'nexora_customer_token';
export const ADMIN_TOKEN_KEY = 'nexora_admin_token';

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.status = status;
    this.data = data;
    this.code = data?.code || null;
  }
}

async function request(path, { method = 'GET', body, tokenKey, rawResponse = false } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (tokenKey) {
    const token = localStorage.getItem(tokenKey);
    if (token) {
      if (tokenKey === CUSTOMER_TOKEN_KEY) {
        headers['x-customer-token'] = token;
      } else {
        headers.Authorization = `Bearer ${token}`;
      }
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (rawResponse) {
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(errData.message || `Request failed (${res.status})`, res.status, errData);
    }
    return res;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export const api = {
  // Public
  getCampaign: () => request('/api/campaign'),

  // Customer
  registerCustomer: (payload) => request('/api/customers/register', { method: 'POST', body: payload }),
  recoverCustomer: (payload) => request('/api/customers/recover', { method: 'POST', body: payload }),
  getMeCustomer: () => request('/api/customers/me', { tokenKey: CUSTOMER_TOKEN_KEY }),
  spinWheel: () => request('/api/customers/spin', { method: 'POST', tokenKey: CUSTOMER_TOKEN_KEY }),
  getCoupon: (code) => request(`/api/customers/coupon/${encodeURIComponent(code)}`, { tokenKey: CUSTOMER_TOKEN_KEY }),

  // Staff / Admin coupon console
  verifyCoupon: (code) => request(`/api/coupons/verify/${encodeURIComponent(code)}`, { tokenKey: ADMIN_TOKEN_KEY }),
  redeemCoupon: (code, billAmount) =>
    request('/api/coupons/redeem', {
      method: 'POST',
      body: {
        code,
        ...(billAmount !== undefined && billAmount !== '' && billAmount !== null
          ? { billAmount: Number(billAmount) }
          : {}),
      },
      tokenKey: ADMIN_TOKEN_KEY,
    }),

  // Admin
  adminLogin: (payload) => request('/api/admin/login', { method: 'POST', body: payload }),
  adminLogout: () => request('/api/admin/logout', { method: 'POST', tokenKey: ADMIN_TOKEN_KEY }),
  getAdminMe: () => request('/api/admin/me', { tokenKey: ADMIN_TOKEN_KEY }),
  getAdminStats: () => request('/api/admin/stats', { tokenKey: ADMIN_TOKEN_KEY }),
  listCustomers: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    return request(`/api/admin/customers?${qs.toString()}`, { tokenKey: ADMIN_TOKEN_KEY });
  },
  getCustomerDetail: (id) => request(`/api/admin/customers/${id}`, { tokenKey: ADMIN_TOKEN_KEY }),
  updateCouponStatus: (id, status) =>
    request(`/api/admin/customers/${id}/coupon-status`, {
      method: 'PATCH',
      body: { status },
      tokenKey: ADMIN_TOKEN_KEY,
    }),
  exportCustomersCsv: async (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    return request(`/api/admin/customers/export?${qs.toString()}`, {
      tokenKey: ADMIN_TOKEN_KEY,
      rawResponse: true,
    });
  },
  getAdminSettings: () => request('/api/admin/settings', { tokenKey: ADMIN_TOKEN_KEY }),
  updateAdminSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: payload, tokenKey: ADMIN_TOKEN_KEY }),
  syncAllSheets: () => request('/api/admin/sync/sheets', { method: 'POST', tokenKey: ADMIN_TOKEN_KEY }),
  syncSingleSheet: (id) =>
    request(`/api/admin/customers/${id}/sync-sheets`, { method: 'POST', tokenKey: ADMIN_TOKEN_KEY }),
  retrySingleWhatsApp: (id) =>
    request(`/api/admin/customers/${id}/retry-whatsapp`, { method: 'POST', tokenKey: ADMIN_TOKEN_KEY }),
  listTeam: () => request('/api/admin/team', { tokenKey: ADMIN_TOKEN_KEY }),
  createTeamUser: (payload) =>
    request('/api/admin/team', { method: 'POST', body: payload, tokenKey: ADMIN_TOKEN_KEY }),
};
