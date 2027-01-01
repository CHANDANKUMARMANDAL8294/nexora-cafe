import { Router } from 'express';
import {
  registerCustomer,
  recoverCustomerSession,
  getCurrentCustomer,
  executeSpin,
  getCustomerCoupon,
} from '../controllers/customerController.js';
import { requireCustomer } from '../middleware/customerSession.js';
import { registerLimiter, recoverLimiter, spinLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', registerLimiter, registerCustomer);
router.post('/recover', recoverLimiter, recoverCustomerSession);
router.get('/me', requireCustomer, getCurrentCustomer);
router.post('/spin', spinLimiter, requireCustomer, executeSpin);
router.get('/coupon/:code', requireCustomer, getCustomerCoupon);

export default router;
