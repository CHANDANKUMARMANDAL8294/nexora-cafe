import { Router } from 'express';
import { verifyCoupon, redeemCoupon } from '../controllers/couponController.js';
import { requireStaffOrAdmin } from '../middleware/auth.js';
import { couponVerifyLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Both cafe staff and admins can verify & redeem coupons (never unauthenticated public users)
router.use(requireStaffOrAdmin, couponVerifyLimiter);

router.get('/verify/:code', verifyCoupon);
router.post('/verify', verifyCoupon);
router.post('/redeem', redeemCoupon);

export default router;
