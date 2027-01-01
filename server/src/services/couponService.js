import crypto from 'node:crypto';
import { Customer } from '../models/Customer.js';

// Excludes ambiguous characters (0, O, 1, I, L) for easy reading at the cafe counter
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function randomCodePart(length = 5) {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return out;
}

export async function generateUniqueCouponCode() {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const length = attempt < 8 ? 5 : 6;
    const candidate = `NEXORA-${randomCodePart(length)}`;
    const exists = await Customer.exists({ couponCode: candidate });
    if (!exists) return candidate;
  }
  return `NEXORA-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function computeExpiryDate(days = 14) {
  const safeDays = Math.min(365, Math.max(1, Number(days) || 14));
  const expiry = new Date();
  expiry.setUTCDate(expiry.getUTCDate() + safeDays);
  // Set end-of-day IST (18:29:59 UTC == 23:59:59 IST)
  expiry.setUTCHours(18, 29, 59, 999);
  return expiry;
}
