import crypto from 'node:crypto';
import { Customer, getNextCustomerId } from '../models/Customer.js';
import { getCampaignSettings, ALLOWED_DISCOUNTS, MAX_ALLOWED_DISCOUNT } from '../models/Settings.js';
import {
  validateRegistrationInput,
  normalizeIndianMobile,
  validateCouponCode,
} from '../utils/validators.js';
import { formatISODateOnly, serializePublicCustomer } from '../utils/formatters.js';
import { signCustomerToken, setCustomerCookie } from '../middleware/customerSession.js';
import { selectWeightedReward } from '../services/rewardEngine.js';
import { generateUniqueCouponCode, computeExpiryDate } from '../services/couponService.js';
import { syncCustomerToSheets } from '../services/googleSheets.js';
import { sendSpinRewardWhatsApp } from '../services/whatsapp.js';

function hashIp(ip) {
  if (!ip) return null;
  return crypto.createHash('sha256').update(String(ip)).digest('hex').slice(0, 16);
}

export async function registerCustomer(req, res, next) {
  try {
    const settings = await getCampaignSettings();
    if (!settings.campaignEnabled) {
      return res.status(403).json({
        success: false,
        code: 'CAMPAIGN_PAUSED',
        message: 'Our Spin & Win campaign is currently paused. Please check back soon!',
      });
    }

    const validation = validateRegistrationInput(req.body);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Please correct the highlighted fields.',
        errors: validation.errors,
      });
    }

    const { fullName, mobileNumber, dateOfBirth, whatsappConsent } = validation.data;

    const existing = await Customer.findOne({ mobileNumber });
    if (existing) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_MOBILE',
        message:
          'This mobile number is already registered with NEXORA CAFE. Use "Already Registered?" with your date of birth to view your reward.',
        hasSpun: existing.hasSpun,
      });
    }

    const customerId = await getNextCustomerId();
    const customer = await Customer.create({
      customerId,
      fullName,
      mobileNumber,
      dateOfBirth,
      whatsappConsent,
      consentTimestamp: whatsappConsent ? new Date() : null,
      hasSpun: false,
      couponStatus: 'PENDING_SPIN',
      whatsappStatus: whatsappConsent ? 'PENDING' : 'NO_CONSENT',
      sheetsSyncStatus: 'PENDING',
      registrationIpHash: hashIp(req.ip),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 250),
    });

    const token = signCustomerToken(customer);
    setCustomerCookie(res, token);

    // Non-blocking Google Sheets append (failure safely persisted as FAILED/PENDING for retry worker)
    syncCustomerToSheets(customer).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Welcome to NEXORA CAFE! You are ready to spin.',
      token,
      customer: serializePublicCustomer(customer),
    });
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.mobileNumber) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_MOBILE',
        message: 'This mobile number is already registered with NEXORA CAFE.',
      });
    }
    next(err);
  }
}

/**
 * Allows returning customers who cleared cookies or switched devices to securely
 * resume or view their coupon by matching BOTH Mobile Number AND Date of Birth.
 */
export async function recoverCustomerSession(req, res, next) {
  try {
    const mobileNumber = normalizeIndianMobile(req.body?.mobileNumber);
    const rawDob = String(req.body?.dateOfBirth || '').trim();

    if (!/^[6-9]\d{9}$/.test(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit Indian mobile number.',
      });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDob)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your registered date of birth.',
      });
    }

    const customer = await Customer.findOne({ mobileNumber });
    if (!customer || formatISODateOnly(customer.dateOfBirth) !== rawDob) {
      return res.status(404).json({
        success: false,
        message: 'No matching registration found for that mobile number and date of birth.',
      });
    }

    const token = signCustomerToken(customer);
    setCustomerCookie(res, token);

    return res.json({
      success: true,
      message: 'Welcome back to NEXORA CAFE!',
      token,
      customer: serializePublicCustomer(customer),
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentCustomer(req, res, next) {
  try {
    const customer = req.customer;
    // Dynamically flag expired coupon display without altering already-redeemed
    if (
      customer.couponStatus === 'ACTIVE' &&
      customer.couponExpiry &&
      customer.couponExpiry.getTime() < Date.now()
    ) {
      customer.couponStatus = 'EXPIRED';
      await customer.save();
    }

    return res.json({
      success: true,
      customer: serializePublicCustomer(customer),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Atomic, tamper-proof server-side Spin & Win handler.
 * - Uses MongoDB findOneAndUpdate({ _id, hasSpun: false }) so concurrent double clicks NEVER spin twice.
 * - Uses crypto.randomInt weighted reward strictly capped at <= 10%.
 * - Generates unique coupon code and triggers WhatsApp + Google Sheets update.
 */
export async function executeSpin(req, res, next) {
  try {
    const settings = await getCampaignSettings();
    if (!settings.campaignEnabled) {
      return res.status(403).json({
        success: false,
        code: 'CAMPAIGN_PAUSED',
        message: 'The Spin & Win campaign is currently paused.',
      });
    }

    const currentCustomer = req.customer;
    if (currentCustomer.hasSpun) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_SPUN',
        message: 'You have already used your spin! Here is your saved reward.',
        customer: serializePublicCustomer(currentCustomer),
      });
    }

    // 1. Server generates reward securely (cannot be spoofed from frontend)
    const reward = selectWeightedReward(settings.probabilities);
    if (reward.discount < 0 || reward.discount > MAX_ALLOWED_DISCOUNT) {
      throw new Error('Reward ceiling assertion failed.');
    }

    // 2. Generate unique coupon code for every spin
    const couponCode = await generateUniqueCouponCode();
    const couponExpiry = computeExpiryDate(settings.couponExpiryDays);
    const couponStatus = reward.discount > 0 ? 'ACTIVE' : 'NO_DISCOUNT';
    const initialWhatsAppStatus = !currentCustomer.whatsappConsent
      ? 'NO_CONSENT'
      : reward.discount > 0
      ? 'PENDING'
      : 'NOT_APPLICABLE';

    // 3. Atomic single-spin lock in MongoDB
    const updated = await Customer.findOneAndUpdate(
      { _id: currentCustomer._id, hasSpun: false },
      {
        $set: {
          hasSpun: true,
          spunAt: new Date(),
          winningDiscount: reward.discount,
          couponCode,
          couponStatus,
          couponExpiry,
          minPurchaseSnapshot: reward.discount > 0 ? settings.minPurchaseAmount : 0,
          redemptionRulesSnapshot: settings.redemptionRules,
          whatsappStatus: initialWhatsAppStatus,
        },
      },
      { new: true }
    );

    if (!updated) {
      // Another concurrent request completed the spin first — return the real persisted result
      const fresh = await Customer.findById(currentCustomer._id);
      return res.status(409).json({
        success: false,
        code: 'ALREADY_SPUN',
        message: 'You have already used your spin!',
        customer: serializePublicCustomer(fresh),
      });
    }

    // 4. Send WhatsApp template (if consented & discount > 0 & configured) and update Sheets row
    // We await WhatsApp briefly so status returned to UI is honest, then sync the final row to Sheets
    const waResult = await sendSpinRewardWhatsApp(updated);
    const latest = await Customer.findById(updated._id);

    // Non-blocking Google Sheets update on the SAME customer row
    syncCustomerToSheets(latest).catch(() => {});

    return res.json({
      success: true,
      message:
        reward.discount > 0
          ? `Congratulations ${latest.fullName}! You won ${reward.discount}% OFF!`
          : `Thank you for playing, ${latest.fullName}! Enjoy your coffee moment at NEXORA.`,
      spinResult: {
        discount: reward.discount,
        label: reward.label,
        segmentIndex: ALLOWED_DISCOUNTS.indexOf(reward.discount),
        couponCode: latest.couponCode,
        whatsappResultStatus: waResult.status,
      },
      customer: serializePublicCustomer(latest),
    });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerCoupon(req, res, next) {
  try {
    const check = validateCouponCode(req.params.code);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.error });
    }

    // Customers can only fetch their OWN coupon
    const customer = req.customer;
    if (!customer.couponCode || customer.couponCode !== check.code) {
      return res.status(404).json({
        success: false,
        message: 'Coupon not found for your account.',
      });
    }

    if (
      customer.couponStatus === 'ACTIVE' &&
      customer.couponExpiry &&
      customer.couponExpiry.getTime() < Date.now()
    ) {
      customer.couponStatus = 'EXPIRED';
      await customer.save();
    }

    return res.json({
      success: true,
      customer: serializePublicCustomer(customer),
    });
  } catch (err) {
    next(err);
  }
}
