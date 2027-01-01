import { Router } from 'express';
import {
  adminLogin,
  adminLogout,
  getAdminMe,
  getDashboardStats,
  listCustomers,
  getCustomerDetail,
  updateCustomerCouponStatus,
  exportCustomersCsv,
  getAdminSettings,
  updateAdminSettings,
  triggerSheetsSync,
  retrySingleSheetsSync,
  retrySingleWhatsApp,
  listTeamUsers,
  createTeamUser,
} from '../controllers/adminController.js';
import { requireStaffOrAdmin, requireAdminOnly } from '../middleware/auth.js';
import { adminLoginLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/login', adminLoginLimiter, adminLogin);
router.post('/logout', adminLogout);
router.get('/me', requireStaffOrAdmin, getAdminMe);

// Admin-only management endpoints
router.use(requireAdminOnly);

router.get('/stats', getDashboardStats);
router.get('/customers', listCustomers);
router.get('/customers/export', exportCustomersCsv);
router.get('/customers/:id', getCustomerDetail);
router.patch('/customers/:id/coupon-status', updateCustomerCouponStatus);
router.post('/customers/:id/sync-sheets', retrySingleSheetsSync);
router.post('/customers/:id/retry-whatsapp', retrySingleWhatsApp);

router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);

router.post('/sync/sheets', triggerSheetsSync);

router.get('/team', listTeamUsers);
router.post('/team', createTeamUser);

export default router;
