import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Admin } from '../models/Admin.js';
import { Tenant } from '../models/Tenant.js';

export const SAAS_COOKIE_NAME = 'nexora_saas_token';

export function signUserToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
      tenantId: user.tenantId ? user.tenantId.toString() : null,
      name: user.name,
      typ: 'saas_user',
    },
    env.JWT_ADMIN_SECRET,
    { expiresIn: '24h', issuer: 'nexora-saas' }
  );
}

export function setUserCookie(res, token) {
  res.cookie(SAAS_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearUserCookie(res) {
  res.clearCookie(SAAS_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SECURE ? 'none' : 'lax',
    path: '/',
  });
}

function extractToken(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return req.cookies?.[SAAS_COOKIE_NAME] || req.cookies?.nexora_admin_token || null;
}

/**
 * Verifies unified SaaS JWT (also bridges legacy admin tokens seamlessly).
 * Authoritatively attaches req.user & req.tenantId — NEVER trusts client-sent tenantId!
 */
export async function requireSaasAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
    }

    const payload = jwt.verify(token, env.JWT_ADMIN_SECRET);
    if (payload.typ === 'saas_user') {
      const user = await User.findById(payload.sub);
      if (!user || !user.isActive || user.accountStatus === 'SUSPENDED') {
        return res.status(401).json({ success: false, message: 'Account is inactive or suspended.' });
      }
      req.user = user;
      req.tenantId = user.tenantId || null;

      if (user.role !== 'super_admin' && user.tenantId) {
        const tenant = await Tenant.findById(user.tenantId);
        if (!tenant) {
          return res.status(403).json({ success: false, message: 'Associated cafe tenant not found.' });
        }
        req.tenant = tenant;
      }
      return next();
    }

    // Backwards compatibility bridge for legacy Admin JWTs
    if (payload.typ === 'admin') {
      const admin = await Admin.findById(payload.sub);
      if (!admin || !admin.isActive) {
        return res.status(401).json({ success: false, message: 'Account no longer active.' });
      }
      const mappedRole = admin.role === 'admin' ? 'owner' : 'staff';
      const defaultTenant = await Tenant.findOne({ slug: 'nexora-cafe' });
      req.user = {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: mappedRole,
        tenantId: defaultTenant?._id || null,
        permissions: ['*'],
      };
      req.tenantId = defaultTenant?._id || null;
      req.tenant = defaultTenant || null;
      return next();
    }

    return res.status(403).json({ success: false, message: 'Invalid session type.' });
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please sign in again.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    requireSaasAuth(req, res, () => {
      if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to access this resource.',
        });
      }
      return next();
    });
  };
}

export const requireSuperAdmin = requireRole('super_admin');
export const requireTenantUser = (req, res, next) => {
  requireSaasAuth(req, res, () => {
    if (req.user.role === 'super_admin') {
      // Super admin must explicitly inspect tenants through /api/super-admin/*
      return next();
    }
    if (!req.tenantId) {
      return res.status(403).json({ success: false, message: 'No cafe tenant linked to your account.' });
    }
    if (req.tenant?.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        code: 'TENANT_SUSPENDED',
        message: 'This cafe account has been suspended. Please contact NEXORA support.',
      });
    }
    return next();
  });
};

export const requireOwnerOrManager = (req, res, next) => {
  requireTenantUser(req, res, () => {
    if (!['owner', 'manager', 'super_admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Owner or manager access required.' });
    }
    return next();
  });
};

export const requireOwnerOnly = (req, res, next) => {
  requireTenantUser(req, res, () => {
    if (!['owner', 'super_admin'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Cafe owner privileges required.' });
    }
    return next();
  });
};

/**
 * Resolves tenant for public storefront requests by :slug OR subdomain OR custom domain.
 */
export async function resolvePublicTenant(req, res, next) {
  try {
    let tenant = null;
    const slug = (req.params.slug || '').toLowerCase().trim();

    if (slug) {
      tenant = await Tenant.findOne({ slug });
    } else {
      const host = String(req.headers.host || '').split(':')[0].toLowerCase();
      if (host && !['localhost', '127.0.0.1'].includes(host) && !host.endsWith('.vercel.app')) {
        tenant = await Tenant.findOne({ customDomain: host });
        if (!tenant && host.endsWith(`.${env.PLATFORM_DOMAIN}`)) {
          const sub = host.replace(`.${env.PLATFORM_DOMAIN}`, '');
          if (sub && sub !== 'www' && sub !== 'app') {
            tenant = await Tenant.findOne({ slug: sub });
          }
        }
      }
    }

    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Cafe not found.' });
    }
    req.publicTenant = tenant;
    return next();
  } catch (err) {
    return next(err);
  }
}
