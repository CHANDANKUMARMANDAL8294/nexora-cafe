import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Customer } from '../models/Customer.js';

export const CUSTOMER_COOKIE_NAME = 'nexora_customer_token';

export function signCustomerToken(customer) {
  return jwt.sign(
    {
      sub: customer._id.toString(),
      customerId: customer.customerId,
      typ: 'customer',
    },
    env.JWT_CUSTOMER_SECRET,
    { expiresIn: '30d', issuer: 'nexora-cafe' }
  );
}

export function setCustomerCookie(res, token) {
  res.cookie(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function extractCustomerToken(req) {
  const header = req.headers['x-customer-token'];
  if (typeof header === 'string' && header.trim()) {
    return header.trim();
  }
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return req.cookies?.[CUSTOMER_COOKIE_NAME] || null;
}

export async function requireCustomer(req, res, next) {
  try {
    const token = extractCustomerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        code: 'NO_SESSION',
        message: 'Please complete registration to continue.',
      });
    }
    const payload = jwt.verify(token, env.JWT_CUSTOMER_SECRET, { issuer: 'nexora-cafe' });
    if (payload.typ !== 'customer') {
      return res.status(401).json({ success: false, message: 'Invalid customer session.' });
    }
    const customer = await Customer.findById(payload.sub);
    if (!customer) {
      return res.status(401).json({
        success: false,
        code: 'CUSTOMER_NOT_FOUND',
        message: 'Registration record not found. Please register again.',
      });
    }
    req.customer = customer;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      code: 'SESSION_EXPIRED',
      message: 'Your session expired. Please sign back in with your mobile number & date of birth.',
    });
  }
}
