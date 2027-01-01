import { Customer } from '../models/Customer.js';
import { validateCouponCode } from '../utils/validators.js';
import { formatDisplayDate, maskMobile } from '../utils/formatters.js';
import { syncCustomerToSheets } from '../services/googleSheets.js';

function buildCouponPayload(customer, state) {
  const now = Date.now();
  const isExpired = customer.couponExpiry && customer.couponExpiry.getTime() < now;
  let effectiveStatus = customer.couponStatus;
  if (effectiveStatus === 'ACTIVE' && isExpired) {
    effectiveStatus = 'EXPIRED';
  }

  return {
    state,
    couponCode: customer.couponCode,
    customerId: customer.customerId,
    customerName: customer.fullName,
    mobileMasked: maskMobile(customer.mobileNumber),
    winningDiscount: customer.winningDiscount,
    couponStatus: effectiveStatus,
    couponExpiry: customer.couponExpiry,
    couponExpiryFormatted: formatDisplayDate(customer.couponExpiry),
    minPurchaseAmount: customer.minPurchaseSnapshot || 0,
    redemptionRules: customer.redemptionRulesSnapshot || '',
    spunAt: customer.spunAt,
    redeemedAt: customer.redeemedAt,
    redeemedBy: customer.redeemedBy,
    redeemedBillAmount: customer.redeemedBillAmount ?? null,
    redeemedDiscountAmount: customer.redeemedDiscountAmount ?? null,
    redeemedFinalAmount: customer.redeemedFinalAmount ?? null,
    canRedeem: effectiveStatus === 'ACTIVE' && customer.winningDiscount > 0 && !isExpired,
  };
}

export async function verifyCoupon(req, res, next) {
  try {
    const check = validateCouponCode(req.params.code || req.body?.code || '');
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    const customer = await Customer.findOne({ couponCode: check.code });
    if (!customer) {
      return res.status(404).json({
        success: false,
        state: 'NOT_FOUND',
        message: `Coupon code "${check.code}" was not found in our system.`,
      });
    }

    const now = Date.now();
    if (customer.couponStatus === 'ACTIVE' && customer.couponExpiry && customer.couponExpiry.getTime() < now) {
      customer.couponStatus = 'EXPIRED';
      await customer.save();
      syncCustomerToSheets(customer).catch(() => {});
    }

    let state = 'VALID';
    let message = `Valid coupon! ${customer.winningDiscount}% OFF ready to redeem.`;
    if (customer.couponStatus === 'REDEEMED') {
      state = 'ALREADY_REDEEMED';
      message = `This coupon was already redeemed on ${formatDisplayDate(customer.redeemedAt)}.`;
    } else if (customer.couponStatus === 'EXPIRED') {
      state = 'EXPIRED';
      message = `This coupon expired on ${formatDisplayDate(customer.couponExpiry)}.`;
    } else if (customer.couponStatus === 'NO_DISCOUNT' || customer.winningDiscount === 0) {
      state = 'NO_DISCOUNT';
      message = 'This spin resulted in 0% discount (no redeemable offer).';
    } else if (customer.couponStatus === 'CANCELLED') {
      state = 'CANCELLED';
      message = 'This coupon has been cancelled by an administrator.';
    }

    return res.json({
      success: true,
      message,
      coupon: buildCouponPayload(customer, state),
    });
  } catch (err) {
    next(err);
  }
}

export async function redeemCoupon(req, res, next) {
  try {
    const check = validateCouponCode(req.body?.code || req.params.code || '');
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    // Optional bill amount — server ALWAYS recomputes discount & final payable safely
    const rawBill = req.body?.billAmount;
    const hasBill = rawBill !== undefined && rawBill !== null && rawBill !== '';
    let parsedBill = null;
    if (hasBill) {
      parsedBill = Number(rawBill);
      if (!Number.isFinite(parsedBill) || parsedBill <= 0 || parsedBill > 500000) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid total bill amount between ₹1 and ₹5,00,000.',
        });
      }
      parsedBill = Math.round(parsedBill * 100) / 100;
    }

    const now = new Date();
    // Validate minimum order server-side when staff submits a bill amount
    if (parsedBill !== null) {
      const preCheck = await Customer.findOne({ couponCode: check.code }).select('minPurchaseSnapshot couponStatus winningDiscount');
      if (preCheck && preCheck.couponStatus === 'ACTIVE' && preCheck.minPurchaseSnapshot > 0 && parsedBill < preCheck.minPurchaseSnapshot) {
        return res.status(400).json({
          success: false,
          message: `Minimum order of ₹${preCheck.minPurchaseSnapshot} is required to redeem this coupon.`,
        });
      }
    }

    // Atomic redemption check — prevents double redemption even under simultaneous scans!
    const redeemed = await Customer.findOneAndUpdate(
      {
        couponCode: check.code,
        couponStatus: 'ACTIVE',
        winningDiscount: { $gt: 0, $lte: 10 },
        couponExpiry: { $gte: now },
      },
      {
        $set: {
          couponStatus: 'REDEEMED',
          redeemedAt: now,
          redeemedBy: req.admin.email,
        },
      },
      { new: true }
    );

    if (!redeemed) {
      const existing = await Customer.findOne({ couponCode: check.code });
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: `Coupon code "${check.code}" does not exist.`,
        });
      }
      if (existing.couponStatus === 'REDEEMED') {
        return res.status(409).json({
          success: false,
          message: `Coupon already redeemed on ${formatDisplayDate(existing.redeemedAt)} by ${existing.redeemedBy || 'staff'}.`,
          coupon: buildCouponPayload(existing, 'ALREADY_REDEEMED'),
        });
      }
      if (existing.couponStatus === 'NO_DISCOUNT' || existing.winningDiscount === 0) {
        return res.status(400).json({
          success: false,
          message: 'This is a 0% participation coupon and cannot be redeemed for a discount.',
          coupon: buildCouponPayload(existing, 'NO_DISCOUNT'),
        });
      }
      if (existing.couponExpiry && existing.couponExpiry < now) {
        if (existing.couponStatus === 'ACTIVE') {
          existing.couponStatus = 'EXPIRED';
          await existing.save();
          syncCustomerToSheets(existing).catch(() => {});
        }
        return res.status(410).json({
          success: false,
          message: `Coupon expired on ${formatDisplayDate(existing.couponExpiry)}.`,
          coupon: buildCouponPayload(existing, 'EXPIRED'),
        });
      }
      return res.status(400).json({
        success: false,
        message: `Coupon cannot be redeemed (status: ${existing.couponStatus}).`,
        coupon: buildCouponPayload(existing, existing.couponStatus),
      });
    }

    // If staff entered a bill amount, calculate & persist exact discount / final payable server-side
    if (parsedBill !== null) {
      const discountAmount = Math.round(((parsedBill * redeemed.winningDiscount) / 100) * 100) / 100;
      const finalAmount = Math.round((parsedBill - discountAmount) * 100) / 100;
      redeemed.redeemedBillAmount = parsedBill;
      redeemed.redeemedDiscountAmount = discountAmount;
      redeemed.redeemedFinalAmount = finalAmount;
      await redeemed.save();
    }

    // Update the SAME customer row in Google Sheets
    syncCustomerToSheets(redeemed).catch(() => {});

    return res.json({
      success: true,
      message:
        parsedBill !== null
          ? `Coupon ${redeemed.couponCode} redeemed! Final payable: ₹${redeemed.redeemedFinalAmount.toFixed(2)}`
          : `Coupon ${redeemed.couponCode} (${redeemed.winningDiscount}% OFF) marked as redeemed!`,
      coupon: buildCouponPayload(redeemed, 'REDEEMED'),
    });
  } catch (err) {
    next(err);
  }
}
