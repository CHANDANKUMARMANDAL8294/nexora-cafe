import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/Admin.js';

export const ADMIN_COOKIE_NAME = 'nexora_admin_token';

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: admin._id.toString(),
      email: admin.email,
      role: admin.role,
      name: admin.name,
      typ: 'admin',
    },
    env.JWT_ADMIN_SECRET,
    { expiresIn: '12h', issuer: 'nexora-cafe' }
  );
}

export function setAdminCookie(res, token) {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
    maxAge: 12 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAdminCookie(res) {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
    path: '/',
  });
}

function extractAdminToken(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return req.cookies?.[ADMIN_COOKIE_NAME] || null;
}

export async function requireStaffOrAdmin(req, res, next) {
  try {
    const token = extractAdminToken(req);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
    }
    const payload = jwt.verify(token, env.JWT_ADMIN_SECRET, { issuer: 'nexora-cafe' });
    if (payload.typ !== 'admin') {
      return res.status(403).json({ success: false, message: 'Invalid session type.' });
    }
    const admin = await Admin.findById(payload.sub);
    if (!admin || !admin.isActive) {
      return res.status(401).json({ success: false, message: 'Account no longer active.' });
    }
    req.admin = admin;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please sign in again.' });
  }
}

export async function requireAdminOnly(req, res, next) {
  return requireStaffOrAdmin(req, res, () => {
    if (req.admin.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Administrator privileges required.' });
    }
    return next();
  });
}
