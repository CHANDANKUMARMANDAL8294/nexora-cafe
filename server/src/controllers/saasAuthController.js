import { User } from '../models/User.js';
import { Tenant } from '../models/Tenant.js';
import { Subscription } from '../models/billing.js';
import { CafeSettings, Campaign } from '../models/saasEntities.js';
import { DEFAULT_PROBABILITIES } from '../models/Settings.js';
import { signUserToken, setUserCookie, clearUserCookie } from '../middleware/saasAuth.js';
import { generateSecureToken, hashToken } from '../utils/cryptoBox.js';
import { cleanString } from '../utils/validators.js';
import { nextCafeId } from '../services/saasSeed.js';
import { seedStarterCatalogForTenant } from '../services/starterCatalog.js';
import { sendPasswordResetEmail, sendOwnerInviteEmail } from '../services/emailService.js';
import { logAudit } from '../services/auditService.js';
import { env } from '../config/env.js';

function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'cafe';
}

export async function saasLogin(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (user.accountStatus === 'PENDING_SETUP') {
      return res.status(403).json({
        success: false,
        code: 'PENDING_SETUP',
        message: 'Please set up your password using the invitation link sent to your email first.',
      });
    }
    if (!user.isActive || user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ success: false, message: 'Your account has been suspended.' });
    }

    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    let tenant = null;
    if (user.tenantId) {
      tenant = await Tenant.findById(user.tenantId);
      if (tenant?.status === 'SUSPENDED' && user.role !== 'super_admin') {
        return res.status(403).json({
          success: false,
          message: 'This cafe account is currently suspended. Please contact NEXORA support.',
        });
      }
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signUserToken(user);
    setUserCookie(res, token);

    await logAudit({ req, actor: user, tenantId: user.tenantId, action: 'USER_LOGIN', resourceType: 'User', resourceId: user._id });

    return res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        permissions: user.permissions,
        emailVerified: user.emailVerified,
      },
      tenant: tenant
        ? {
            id: tenant._id,
            cafeId: tenant.cafeId,
            name: tenant.name,
            slug: tenant.slug,
            status: tenant.status,
            currentPlanSlug: tenant.currentPlanSlug,
            trialEndsAt: tenant.trialEndsAt,
            subscriptionEndsAt: tenant.subscriptionEndsAt,
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
}

export function saasLogout(_req, res) {
  clearUserCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
}

export async function saasMe(req, res) {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      tenantId: req.user.tenantId,
      permissions: req.user.permissions,
      emailVerified: req.user.emailVerified,
    },
    tenant: req.tenant
      ? {
          id: req.tenant._id,
          cafeId: req.tenant.cafeId,
          name: req.tenant.name,
          slug: req.tenant.slug,
          status: req.tenant.status,
          currentPlanSlug: req.tenant.currentPlanSlug,
          trialEndsAt: req.tenant.trialEndsAt,
          subscriptionEndsAt: req.tenant.subscriptionEndsAt,
          customDomain: req.tenant.customDomain,
        }
      : null,
  });
}

// Self-serve Cafe Owner Registration (with 14-day Free Trial)
export async function selfServeRegisterCafe(req, res, next) {
  try {
    const cafeName = cleanString(req.body?.cafeName);
    const ownerName = cleanString(req.body?.ownerName);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const mobile = String(req.body?.mobile || '').replace(/\D/g, '').slice(0, 12);
    const password = String(req.body?.password || '');
    const city = cleanString(req.body?.city || '');
    const planSlug = ['starter', 'professional', 'premium'].includes(req.body?.planSlug)
      ? req.body.planSlug
      : 'professional';

    if (cafeName.length < 2) return res.status(400).json({ success: false, message: 'Cafe name is required.' });
    if (ownerName.length < 2) return res.status(400).json({ success: false, message: 'Owner name is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Valid email is required.' });
    }
    if (mobile.length < 10) return res.status(400).json({ success: false, message: 'Valid mobile number is required.' });
    if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const baseSlug = slugify(cafeName);
    let slug = baseSlug;
    let suffix = 1;
    while (await Tenant.exists({ slug })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const cafeId = await nextCafeId();
    const trialEndsAt = new Date();
    trialEndsAt.setUTCDate(trialEndsAt.getUTCDate() + 14);

    const tenant = await Tenant.create({
      cafeId,
      name: cafeName,
      slug,
      ownerName,
      ownerEmail: email,
      ownerMobile: mobile,
      city,
      status: 'TRIAL',
      currentPlanSlug: planSlug,
      trialEndsAt,
      subscriptionEndsAt: trialEndsAt,
    });

    const passwordHash = await User.hashPassword(password);
    const { raw: verifyRaw, hash: verifyHash } = generateSecureToken();
    const user = await User.create({
      tenantId: tenant._id,
      name: ownerName,
      email,
      mobile,
      passwordHash,
      role: 'owner',
      permissions: ['*'],
      isActive: true,
      emailVerified: false,
      accountStatus: 'ACTIVE',
      verifyTokenHash: verifyHash,
      verifyExpiresAt: new Date(Date.now() + 48 * 3600 * 1000),
    });

    await Subscription.create({
      tenantId: tenant._id,
      planSlug,
      billingCycle: 'trial',
      status: 'TRIAL',
      amount: 0,
      endsAt: trialEndsAt,
    });

    await CafeSettings.create({
      tenantId: tenant._id,
      cafeName,
      email,
      contactNumber: mobile,
      address: city,
    });

    await Campaign.create({
      tenantId: tenant._id,
      name: `${cafeName} Spin & Win`,
      slug: 'default-spin',
      description: 'Scan, spin and unlock up to 10% OFF!',
      isEnabled: true,
      maxDiscount: 10,
      couponExpiryDays: 14,
      minPurchaseAmount: 299,
      probabilities: DEFAULT_PROBABILITIES,
    });

    await seedStarterCatalogForTenant(tenant._id);

    sendOwnerInviteEmail({
      tenant,
      ownerName,
      email,
      setupUrl: `${env.PUBLIC_APP_URL}/activate-account?token=${verifyRaw}`,
    }).catch(() => {});

    const token = signUserToken(user);
    setUserCookie(res, token);

    await logAudit({ req, actor: user, tenantId: tenant._id, action: 'CAFE_SELF_SIGNUP', resourceType: 'Tenant', resourceId: tenant._id });

    return res.status(201).json({
      success: true,
      message: `Welcome! ${cafeName} is live with a 14-day free trial.`,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: tenant._id,
      },
      tenant,
    });
  } catch (err) {
    next(err);
  }
}

export async function activateAccount(req, res, next) {
  try {
    const rawToken = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');
    if (!rawToken) return res.status(400).json({ success: false, message: 'Activation token is required.' });
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const hash = hashToken(rawToken);
    const user = await User.findOne({
      inviteTokenHash: hash,
      inviteExpiresAt: { $gte: new Date() },
    }).select('+inviteTokenHash +inviteExpiresAt');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired activation link.' });
    }

    user.passwordHash = await User.hashPassword(password);
    user.accountStatus = 'ACTIVE';
    user.emailVerified = true;
    user.inviteTokenHash = null;
    user.inviteExpiresAt = null;
    await user.save();

    if (user.tenantId) {
      const tenant = await Tenant.findById(user.tenantId);
      if (tenant && tenant.status === 'PENDING_ACTIVATION') {
        tenant.status = tenant.isComplimentary ? 'ACTIVE' : 'TRIAL';
        await tenant.save();
      }
    }

    await logAudit({ req, actor: user, tenantId: user.tenantId, action: 'OWNER_ACCOUNT_ACTIVATED', resourceType: 'User', resourceId: user._id });

    const token = signUserToken(user);
    setUserCookie(res, token);

    return res.json({
      success: true,
      message: 'Account activated successfully! Welcome to NEXORA.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const user = await User.findOne({ email });
    // Always return generic success message to prevent email enumeration
    if (user) {
      const { raw, hash } = generateSecureToken();
      user.resetTokenHash = hash;
      user.resetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      await sendPasswordResetEmail({
        tenantId: user.tenantId,
        name: user.name,
        email: user.email,
        resetUrl: `${env.PUBLIC_APP_URL}/reset-password?token=${raw}`,
      });
    }

    return res.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const rawToken = String(req.body?.token || '').trim();
    const password = String(req.body?.password || '');
    if (!rawToken || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Valid token and password (min 8 chars) are required.' });
    }

    const hash = hashToken(rawToken);
    const user = await User.findOne({
      resetTokenHash: hash,
      resetExpiresAt: { $gte: new Date() },
    }).select('+resetTokenHash +resetExpiresAt');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset link.' });
    }

    user.passwordHash = await User.hashPassword(password);
    user.resetTokenHash = null;
    user.resetExpiresAt = null;
    if (user.accountStatus === 'PENDING_SETUP') user.accountStatus = 'ACTIVE';
    await user.save();

    await logAudit({ req, actor: user, tenantId: user.tenantId, action: 'PASSWORD_RESET_COMPLETED', resourceType: 'User', resourceId: user._id });

    return res.json({ success: true, message: 'Password updated! You can now sign in.' });
  } catch (err) {
    next(err);
  }
}
