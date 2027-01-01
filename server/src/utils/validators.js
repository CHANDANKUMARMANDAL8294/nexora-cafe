import { ALLOWED_DISCOUNTS, MAX_ALLOWED_DISCOUNT } from '../models/Settings.js';

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const NAME_REGEX = /^[a-zA-Z\u00C0-\u024F\u0900-\u097F.'\-\s]+$/;
const COUPON_REGEX = /^NEXORA-[A-Z0-9]{4,10}$/;

export function cleanString(input) {
  if (typeof input !== 'string') return '';
  return input.trim().replace(/\s+/g, ' ').replace(/[<>]/g, '');
}

export function normalizeIndianMobile(input) {
  if (typeof input !== 'string' && typeof input !== 'number') return '';
  let digits = String(input).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

export function validateRegistrationInput(body = {}) {
  const errors = {};

  const fullName = cleanString(body.fullName);
  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (fullName.length > 80) {
    errors.fullName = 'Full name must be under 80 characters.';
  } else if (!NAME_REGEX.test(fullName)) {
    errors.fullName = 'Full name can only contain letters, spaces, dots, hyphens, and apostrophes.';
  }

  const mobileNumber = normalizeIndianMobile(body.mobileNumber);
  if (!INDIAN_MOBILE_REGEX.test(mobileNumber)) {
    errors.mobileNumber = 'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
  }

  const rawDob = body.dateOfBirth;
  let parsedDob = null;
  if (!rawDob || typeof rawDob !== 'string') {
    errors.dateOfBirth = 'Please enter your date of birth.';
  } else {
    const match = rawDob.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      errors.dateOfBirth = 'Please enter a valid date in YYYY-MM-DD format.';
    } else {
      const year = Number(match[1]);
      const month = Number(match[2]);
      const day = Number(match[3]);
      const candidate = new Date(Date.UTC(year, month - 1, day));
      const validCalendarDate =
        candidate.getUTCFullYear() === year &&
        candidate.getUTCMonth() === month - 1 &&
        candidate.getUTCDate() === day;

      const now = new Date();
      const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      const ageYears = (todayUtc.getTime() - candidate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);

      if (!validCalendarDate) {
        errors.dateOfBirth = 'Please enter a real calendar date.';
      } else if (candidate > todayUtc) {
        errors.dateOfBirth = 'Date of birth cannot be in the future.';
      } else if (ageYears < 13) {
        errors.dateOfBirth = 'You must be at least 13 years old to participate.';
      } else if (ageYears > 110) {
        errors.dateOfBirth = 'Please enter a valid date of birth.';
      } else {
        parsedDob = candidate;
      }
    }
  }

  const whatsappConsent = Boolean(body.whatsappConsent);

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    data: {
      fullName,
      mobileNumber,
      dateOfBirth: parsedDob,
      whatsappConsent,
    },
  };
}

export function validateCouponCode(raw) {
  const code = cleanString(raw).toUpperCase();
  if (!COUPON_REGEX.test(code)) {
    return { valid: false, code, error: 'Invalid coupon format. Expected format: NEXORA-XXXXX' };
  }
  return { valid: true, code };
}

export function validateProbabilities(list) {
  if (!Array.isArray(list) || list.length !== ALLOWED_DISCOUNTS.length) {
    return { valid: false, error: `Exactly ${ALLOWED_DISCOUNTS.length} segments (0%, 2%, 3%, 5%, 7%, 10%) are required.` };
  }

  const seen = new Set();
  let sum = 0;
  const cleaned = [];

  for (const item of list) {
    const discount = Number(item.discount);
    const probability = Number(item.probability);

    if (!Number.isFinite(discount) || discount < 0 || discount > MAX_ALLOWED_DISCOUNT || !ALLOWED_DISCOUNTS.includes(discount)) {
      return { valid: false, error: `Invalid discount value ${item.discount}. Discounts must never exceed ${MAX_ALLOWED_DISCOUNT}%.` };
    }
    if (seen.has(discount)) {
      return { valid: false, error: `Duplicate discount segment ${discount}% found.` };
    }
    if (!Number.isFinite(probability) || probability < 0 || probability > 100) {
      return { valid: false, error: `Probability for ${discount}% must be between 0 and 100.` };
    }
    seen.add(discount);
    sum += probability;
    cleaned.push({
      discount,
      label: cleanString(item.label || `${discount}% OFF`).slice(0, 20) || `${discount}% OFF`,
      probability: Math.round(probability * 100) / 100,
    });
  }

  if (Math.abs(sum - 100) > 0.01) {
    return { valid: false, error: `Probabilities must add up to 100%. Currently: ${sum.toFixed(2)}%.` };
  }

  cleaned.sort((a, b) => a.discount - b.discount);
  return { valid: true, probabilities: cleaned };
}
