const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
export const SAAS_TOKEN_KEY = 'nexora_saas_token';

async function saasRequest(path, { method = 'GET', body, isFormData = false, raw = false } = {}) {
  const headers = {};
  const token = localStorage.getItem(SAAS_TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (raw) {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    err.data = data;
    throw err;
  }
  return data;
}

export const saasApi = {
  // Public
  getPlans: () => saasRequest('/api/public/plans'),
  getCafeStorefront: (slug) => saasRequest(`/api/public/cafes/${encodeURIComponent(slug)}`),
  getCafeMenu: (slug, params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 'ALL'));
    return saasRequest(`/api/public/cafes/${encodeURIComponent(slug)}/menu?${qs.toString()}`);
  },
  registerCafeCustomer: (slug, payload) =>
    saasRequest(`/api/public/cafes/${encodeURIComponent(slug)}/register`, { method: 'POST', body: payload }),
  spinCafeCustomer: (slug, customerToken) =>
    fetch(`${API_BASE}/api/public/cafes/${encodeURIComponent(slug)}/spin`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(customerToken ? { 'x-customer-token': customerToken } : {}),
      },
    }).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        const e = new Error(d.message || 'Spin failed');
        e.data = d;
        throw e;
      }
      return d;
    }),

  // Unified Auth
  login: (payload) => saasRequest('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => saasRequest('/api/auth/logout', { method: 'POST' }),
  me: () => saasRequest('/api/auth/me'),
  registerCafe: (payload) => saasRequest('/api/auth/register-cafe', { method: 'POST', body: payload }),
  activateAccount: (payload) => saasRequest('/api/auth/activate-account', { method: 'POST', body: payload }),
  forgotPassword: (email) => saasRequest('/api/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (payload) => saasRequest('/api/auth/reset-password', { method: 'POST', body: payload }),

  // Super Admin
  superOverview: () => saasRequest('/api/super-admin/overview'),
  superListCafes: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 'ALL'));
    return saasRequest(`/api/super-admin/cafes?${qs.toString()}`);
  },
  superCreateCafe: (payload) => saasRequest('/api/super-admin/cafes', { method: 'POST', body: payload }),
  superCafeDetail: (id) => saasRequest(`/api/super-admin/cafes/${id}`),
  superCafeAction: (id, payload) => saasRequest(`/api/super-admin/cafes/${id}`, { method: 'PATCH', body: payload }),
  superDeleteCafe: (id) => saasRequest(`/api/super-admin/cafes/${id}`, { method: 'DELETE' }),
  superListPlans: () => saasRequest('/api/super-admin/plans'),
  superUpdatePlan: (slug, payload) => saasRequest(`/api/super-admin/plans/${slug}`, { method: 'PUT', body: payload }),
  superSubscriptions: () => saasRequest('/api/super-admin/subscriptions'),
  superPayments: () => saasRequest('/api/super-admin/payments'),
  superUsers: () => saasRequest('/api/super-admin/users'),
  superEmailLogs: () => saasRequest('/api/super-admin/email-logs'),
  superAuditLogs: () => saasRequest('/api/super-admin/audit-logs'),

  // Tenant Owner / Manager / Staff
  tenantOverview: () => saasRequest('/api/tenant/overview'),
  tenantUploadImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return saasRequest('/api/tenant/upload', { method: 'POST', body: fd, isFormData: true });
  },
  tenantCategories: () => saasRequest('/api/tenant/categories'),
  tenantCreateCategory: (payload) => saasRequest('/api/tenant/categories', { method: 'POST', body: payload }),
  tenantUpdateCategory: (id, payload) => saasRequest(`/api/tenant/categories/${id}`, { method: 'PATCH', body: payload }),
  tenantDeleteCategory: (id) => saasRequest(`/api/tenant/categories/${id}`, { method: 'DELETE' }),
  tenantReorderCategories: (orderedIds) => saasRequest('/api/tenant/categories/reorder', { method: 'POST', body: { orderedIds } }),

  tenantProducts: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v && v !== 'ALL'));
    return saasRequest(`/api/tenant/products?${qs.toString()}`);
  },
  tenantCreateProduct: (payload) => saasRequest('/api/tenant/products', { method: 'POST', body: payload }),
  tenantUpdateProduct: (id, payload) => saasRequest(`/api/tenant/products/${id}`, { method: 'PATCH', body: payload }),
  tenantDuplicateProduct: (id) => saasRequest(`/api/tenant/products/${id}/duplicate`, { method: 'POST' }),
  tenantDeleteProduct: (id) => saasRequest(`/api/tenant/products/${id}`, { method: 'DELETE' }),
  tenantReorderProducts: (orderedIds) => saasRequest('/api/tenant/products/reorder', { method: 'POST', body: { orderedIds } }),
  tenantBulkImport: (products) => saasRequest('/api/tenant/products/bulk-import', { method: 'POST', body: { products } }),
  tenantBulkPrice: (payload) => saasRequest('/api/tenant/products/bulk-price', { method: 'POST', body: payload }),

  tenantCustomers: (search = '') => saasRequest(`/api/tenant/customers?search=${encodeURIComponent(search)}`),
  tenantExportCustomers: () => saasRequest('/api/tenant/customers/export', { raw: true }),
  tenantCampaign: () => saasRequest('/api/tenant/campaign'),
  tenantUpdateCampaign: (payload) => saasRequest('/api/tenant/campaign', { method: 'PUT', body: payload }),
  tenantWebsite: () => saasRequest('/api/tenant/website'),
  tenantUpdateWebsite: (payload) => saasRequest('/api/tenant/website', { method: 'PUT', body: payload }),
  tenantRegenerateQr: () => saasRequest('/api/tenant/qr/regenerate', { method: 'POST' }),
  tenantStaff: () => saasRequest('/api/tenant/staff'),
  tenantCreateStaff: (payload) => saasRequest('/api/tenant/staff', { method: 'POST', body: payload }),
  tenantIntegrations: () => saasRequest('/api/tenant/integrations'),
  tenantSaveWhatsApp: (payload) => saasRequest('/api/tenant/integrations/whatsapp', { method: 'PUT', body: payload }),
  tenantSaveGoogle: (payload) => saasRequest('/api/tenant/integrations/google', { method: 'PUT', body: payload }),
  tenantBilling: () => saasRequest('/api/tenant/billing'),
  tenantCheckout: (payload) => saasRequest('/api/tenant/billing/checkout', { method: 'POST', body: payload }),
  tenantVerifyPayment: (payload) => saasRequest('/api/tenant/billing/verify', { method: 'POST', body: payload }),
};
