import { Router } from 'express';
import multer from 'multer';
import {
  saasLogin,
  saasLogout,
  saasMe,
  selfServeRegisterCafe,
  activateAccount,
  forgotPassword,
  resetPassword,
} from '../controllers/saasAuthController.js';
import {
  getPlatformOverview,
  listCafes,
  createCafeManually,
  getCafeDetail,
  updateCafeAction,
  deleteCafe,
  listPlans,
  updatePlan,
  listSubscriptions,
  listPayments,
  listPlatformUsers,
  listEmailLogs,
  listAuditLogs,
} from '../controllers/superAdminController.js';
import {
  getTenantDashboardOverview,
  listCategories,
  createCategory,
  updateCategory,
  reorderCategories,
  deleteCategory,
  listProducts,
  createProduct,
  updateProduct,
  duplicateProduct,
  deleteProduct,
  reorderProducts,
  bulkImportProductsCsv,
  bulkUpdatePrices,
  uploadImageAsset,
  listTenantCustomers,
  exportTenantCustomersCsv,
  getTenantCampaign,
  updateTenantCampaign,
  getCafeWebsiteSettings,
  updateCafeWebsiteSettings,
  listTenantStaff,
  createTenantStaff,
  getTenantIntegrations,
  saveTenantWhatsApp,
  saveTenantGoogleSheet,
  getTenantBilling,
  regenerateQrVersion,
} from '../controllers/tenantController.js';
import {
  createCheckoutOrder,
  verifyCheckoutPayment,
  handleRazorpayWebhook,
} from '../controllers/billingController.js';
import {
  getPublicCafeStorefront,
  getPublicCafeMenu,
  registerTenantCustomer,
  spinForTenantCustomer,
  getPublicPlans,
} from '../controllers/publicTenantController.js';
import {
  requireSaasAuth,
  requireSuperAdmin,
  requireTenantUser,
  requireOwnerOrManager,
  requireOwnerOnly,
  resolvePublicTenant,
} from '../middleware/saasAuth.js';
import { requireCustomer } from '../middleware/customerSession.js';
import { adminLoginLimiter, registerLimiter, spinLimiter } from '../middleware/rateLimiter.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const router = Router();

// ==================== PUBLIC SAAS & WEBHOOKS ====================
router.get('/public/plans', getPublicPlans);
router.post('/webhooks/razorpay', handleRazorpayWebhook);

// Public tenant storefront (/api/public/cafes/:slug/*)
router.get('/public/cafes/:slug', resolvePublicTenant, getPublicCafeStorefront);
router.get('/public/cafes/:slug/menu', resolvePublicTenant, getPublicCafeMenu);
router.post('/public/cafes/:slug/register', registerLimiter, resolvePublicTenant, registerTenantCustomer);
router.post('/public/cafes/:slug/spin', spinLimiter, resolvePublicTenant, requireCustomer, spinForTenantCustomer);

// ==================== UNIFIED SAAS AUTH ====================
router.post('/auth/login', adminLoginLimiter, saasLogin);
router.post('/auth/logout', saasLogout);
router.get('/auth/me', requireSaasAuth, saasMe);
router.post('/auth/register-cafe', registerLimiter, selfServeRegisterCafe);
router.post('/auth/activate-account', activateAccount);
router.post('/auth/forgot-password', registerLimiter, forgotPassword);
router.post('/auth/reset-password', resetPassword);

// ==================== SUPER ADMIN (/api/super-admin/*) ====================
const superRouter = Router();
superRouter.use(requireSuperAdmin);
superRouter.get('/overview', getPlatformOverview);
superRouter.get('/cafes', listCafes);
superRouter.post('/cafes', createCafeManually);
superRouter.get('/cafes/:id', getCafeDetail);
superRouter.patch('/cafes/:id', updateCafeAction);
superRouter.delete('/cafes/:id', deleteCafe);
superRouter.get('/plans', listPlans);
superRouter.put('/plans/:slug', updatePlan);
superRouter.get('/subscriptions', listSubscriptions);
superRouter.get('/payments', listPayments);
superRouter.get('/users', listPlatformUsers);
superRouter.get('/email-logs', listEmailLogs);
superRouter.get('/audit-logs', listAuditLogs);
router.use('/super-admin', superRouter);

// ==================== TENANT OWNER / MANAGER / STAFF (/api/tenant/*) ====================
const tenantRouter = Router();
tenantRouter.use(requireTenantUser);

tenantRouter.get('/overview', getTenantDashboardOverview);
tenantRouter.post('/upload', requireOwnerOrManager, upload.single('image'), uploadImageAsset);

// Menu categories
tenantRouter.get('/categories', listCategories);
tenantRouter.post('/categories', requireOwnerOrManager, createCategory);
tenantRouter.post('/categories/reorder', requireOwnerOrManager, reorderCategories);
tenantRouter.patch('/categories/:id', requireOwnerOrManager, updateCategory);
tenantRouter.delete('/categories/:id', requireOwnerOrManager, deleteCategory);

// Products
tenantRouter.get('/products', listProducts);
tenantRouter.post('/products', requireOwnerOrManager, createProduct);
tenantRouter.post('/products/reorder', requireOwnerOrManager, reorderProducts);
tenantRouter.post('/products/bulk-import', requireOwnerOrManager, bulkImportProductsCsv);
tenantRouter.post('/products/bulk-price', requireOwnerOrManager, bulkUpdatePrices);
tenantRouter.post('/products/:id/duplicate', requireOwnerOrManager, duplicateProduct);
tenantRouter.patch('/products/:id', requireOwnerOrManager, updateProduct);
tenantRouter.delete('/products/:id', requireOwnerOrManager, deleteProduct);

// Customers & Campaigns
tenantRouter.get('/customers', requireOwnerOrManager, listTenantCustomers);
tenantRouter.get('/customers/export', requireOwnerOrManager, exportTenantCustomersCsv);
tenantRouter.get('/campaign', getTenantCampaign);
tenantRouter.put('/campaign', requireOwnerOrManager, updateTenantCampaign);

// Website Customization & QR
tenantRouter.get('/website', getCafeWebsiteSettings);
tenantRouter.put('/website', requireOwnerOnly, updateCafeWebsiteSettings);
tenantRouter.post('/qr/regenerate', requireOwnerOnly, regenerateQrVersion);

// Staff & RBAC
tenantRouter.get('/staff', requireOwnerOnly, listTenantStaff);
tenantRouter.post('/staff', requireOwnerOnly, createTenantStaff);

// Integrations (encrypted per tenant)
tenantRouter.get('/integrations', requireOwnerOnly, getTenantIntegrations);
tenantRouter.put('/integrations/whatsapp', requireOwnerOnly, saveTenantWhatsApp);
tenantRouter.put('/integrations/google', requireOwnerOnly, saveTenantGoogleSheet);

// Billing & Razorpay
tenantRouter.get('/billing', requireOwnerOnly, getTenantBilling);
tenantRouter.post('/billing/checkout', requireOwnerOnly, createCheckoutOrder);
tenantRouter.post('/billing/verify', requireOwnerOnly, verifyCheckoutPayment);

router.use('/tenant', tenantRouter);

export default router;
