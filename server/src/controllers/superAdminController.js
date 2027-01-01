import { Tenant } from '../models/Tenant.js';
import { User } from '../models/User.js';
import { Customer } from '../models/Customer.js';
import { SubscriptionPlan, Subscription, Payment, Invoice } from '../models/billing.js';
import { CafeSettings, Campaign, EmailLog, AuditLog } from '../models/saasEntities.js';
import { MenuCategory, Product } from '../models/menu.js';
import { DEFAULT_PROBABILITIES } from '../models/Settings.js';
import { nextCafeId } from '../services/saasSeed.js';
import { seedStarterCatalogForTenant } from '../services/starterCatalog.js';
import { generateSecureToken } from '../utils/cryptoBox.js';
import { cleanString } from '../utils/validators.js';
import { sendOwnerInviteEmail, sendPasswordResetEmail, sendSubscriptionEmail } from '../services/emailService.js';
import { addMonths, CYCLE_MONTHS } from '../services/billingService.js';
import { logAudit } from '../services/auditService.js';
import { env } from '../config/env.js';

function slugify(name) {
  return String(name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'cafe';
}

export async function getPlatformOverview(_req, res, next) {
  try {
    const now = new Date();
    const soon = new Date(now.getTime() + 14 * 86400000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

    const [
      totalCafes,
      activeCafes,
      trialCafes,
      expiredCafes,
      suspendedCafes,
      pendingActivation,
      totalCustomers,
      newCafes30d,
      upcomingRenewals,
      pendingPayments,
      paidPayments,
      plans,
      planCounts,
      recentCafes,
      revenueByMonthRaw,
    ] = await Promise.all([
      Tenant.countDocuments(),
      Tenant.countDocuments({ status: 'ACTIVE' }),
      Tenant.countDocuments({ status: 'TRIAL' }),
      Tenant.countDocuments({ status: { $in: ['EXPIRED', 'PAST_DUE', 'GRACE_PERIOD'] } }),
      Tenant.countDocuments({ status: 'SUSPENDED' }),
      Tenant.countDocuments({ status: 'PENDING_ACTIVATION' }),
      Customer.countDocuments(),
      Tenant.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      Tenant.countDocuments({ status: { $in: ['ACTIVE', 'TRIAL'] }, subscriptionEndsAt: { $gte: now, $lte: soon } }),
      Payment.countDocuments({ status: 'CREATED' }),
      Payment.aggregate([{ $match: { status: 'PAID' } }, { $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      SubscriptionPlan.find(),
      Tenant.aggregate([{ $group: { _id: '$currentPlanSlug', count: { $sum: 1 } } }]),
      Tenant.find().sort({ createdAt: -1 }).limit(8),
      Payment.aggregate([
        { $match: { status: 'PAID', paidAt: { $ne: null } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
            revenue: { $sum: '$totalAmount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Estimate MRR from active paid tenants' current plan monthly rate
    const activePaidTenants = await Tenant.find({ status: 'ACTIVE', isComplimentary: false }).select('currentPlanSlug');
    const planPriceMap = new Map(plans.map((p) => [p.slug, p.pricing.monthly || 0]));
    const mrr = activePaidTenants.reduce((sum, t) => sum + (planPriceMap.get(t.currentPlanSlug) || 0), 0);
    const arr = mrr * 12;
    const totalRevenue = paidPayments[0]?.total || 0;
    const conversionRate = totalCafes > 0 ? Number(((activeCafes / totalCafes) * 100).toFixed(1)) : 0;

    return res.json({
      success: true,
      overview: {
        totalCafes,
        activeCafes,
        trialCafes,
        expiredCafes,
        suspendedCafes,
        pendingActivation,
        totalCustomers,
        newCafes30d,
        upcomingRenewals,
        pendingPayments,
        mrr,
        arr,
        totalRevenue,
        conversionRate,
        planDistribution: ['starter', 'professional', 'premium'].map((slug) => ({
          plan: slug,
          count: planCounts.find((p) => p._id === slug)?.count || 0,
        })),
        revenueByMonth: revenueByMonthRaw.map((r) => ({ month: r._id, revenue: r.revenue, count: r.count })),
        recentCafes,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listCafes(req, res, next) {
  try {
    const search = cleanString(req.query.search || '');
    const status = req.query.status || 'ALL';
    const plan = req.query.plan || 'ALL';
    const filter = {};

    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { cafeId: rx }, { ownerEmail: rx }, { ownerName: rx }, { city: rx }, { slug: rx }];
    }
    if (status !== 'ALL') filter.status = status;
    if (plan !== 'ALL') filter.currentPlanSlug = plan;

    const cafes = await Tenant.find(filter).sort({ createdAt: -1 });
    const ids = cafes.map((c) => c._id);

    const [custAgg, prodAgg] = await Promise.all([
      Customer.aggregate([{ $match: { tenantId: { $in: ids } } }, { $group: { _id: '$tenantId', count: { $sum: 1 } } }]),
      Product.aggregate([{ $match: { tenantId: { $in: ids }, isArchived: false } }, { $group: { _id: '$tenantId', count: { $sum: 1 } } }]),
    ]);

    const cMap = new Map(custAgg.map((x) => [String(x._id), x.count]));
    const pMap = new Map(prodAgg.map((x) => [String(x._id), x.count]));

    const enriched = cafes.map((c) => ({
      ...c.toObject(),
      customersCount: cMap.get(String(c._id)) || 0,
      productsCount: pMap.get(String(c._id)) || 0,
    }));

    res.json({ success: true, cafes: enriched });
  } catch (err) {
    next(err);
  }
}

export async function createCafeManually(req, res, next) {
  try {
    const {
      cafeName, ownerName, ownerEmail, ownerMobile,
      address = '', city = '', state = '', pinCode = '',
      planSlug = 'professional', billingCycle = 'monthly',
      trialDays = 14, accountStatus = 'PENDING_ACTIVATION',
    } = req.body || {};

    const cleanName = cleanString(cafeName);
    const cleanOwner = cleanString(ownerName);
    const email = String(ownerEmail || '').trim().toLowerCase();
    const mobile = String(ownerMobile || '').replace(/\D/g, '').slice(0, 12);

    if (cleanName.length < 2) return res.status(400).json({ success: false, message: 'Cafe name is required.' });
    if (cleanOwner.length < 2) return res.status(400).json({ success: false, message: 'Owner full name is required.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: 'Valid owner email is required.' });
    if (mobile.length < 10) return res.status(400).json({ success: false, message: 'Valid owner mobile is required.' });

    if (await User.exists({ email })) {
      return res.status(409).json({ success: false, message: 'An account with this owner email already exists.' });
    }

    const baseSlug = slugify(cleanName);
    let slug = baseSlug;
    let i = 1;
    while (await Tenant.exists({ slug })) slug = `${baseSlug}-${i++}`;

    const cafeId = await nextCafeId();
    const safeTrial = Math.min(90, Math.max(0, Number(trialDays) || 0));
    const now = new Date();
    const endsAt =
      safeTrial > 0
        ? new Date(now.getTime() + safeTrial * 86400000)
        : addMonths(now, CYCLE_MONTHS[billingCycle] || 1);

    const tenant = await Tenant.create({
      cafeId,
      name: cleanName,
      slug,
      ownerName: cleanOwner,
      ownerEmail: email,
      ownerMobile: mobile,
      address: cleanString(address),
      city: cleanString(city),
      state: cleanString(state),
      pinCode: cleanString(pinCode),
      status: accountStatus,
      currentPlanSlug: ['starter', 'professional', 'premium'].includes(planSlug) ? planSlug : 'professional',
      trialEndsAt: safeTrial > 0 ? endsAt : null,
      subscriptionEndsAt: endsAt,
    });

    // Generate single-use hashed invitation token (NO plaintext password emailed!)
    const { raw: inviteRaw, hash: inviteHash } = generateSecureToken();
    const owner = await User.create({
      tenantId: tenant._id,
      name: cleanOwner,
      email,
      mobile,
      passwordHash: null,
      role: 'owner',
      permissions: ['*'],
      isActive: true,
      emailVerified: false,
      accountStatus: 'PENDING_SETUP',
      inviteTokenHash: inviteHash,
      inviteExpiresAt: new Date(Date.now() + 48 * 3600 * 1000),
    });

    await Subscription.create({
      tenantId: tenant._id,
      planSlug: tenant.currentPlanSlug,
      billingCycle: safeTrial > 0 ? 'trial' : billingCycle,
      status: safeTrial > 0 ? 'TRIAL' : 'ACTIVE',
      amount: 0,
      endsAt,
    });

    await CafeSettings.create({
      tenantId: tenant._id,
      cafeName: cleanName,
      email,
      contactNumber: mobile,
      address: [address, city, state, pinCode].filter(Boolean).join(', '),
    });

    await Campaign.create({
      tenantId: tenant._id,
      name: `${cleanName} Spin & Win`,
      slug: 'default-spin',
      description: 'Scan, spin & win up to 10% OFF!',
      isEnabled: true,
      maxDiscount: 10,
      couponExpiryDays: 14,
      minPurchaseAmount: 299,
      probabilities: DEFAULT_PROBABILITIES,
    });

    await seedStarterCatalogForTenant(tenant._id);

    const setupUrl = `${env.PUBLIC_APP_URL}/activate-account?token=${inviteRaw}`;
    const emailRes = await sendOwnerInviteEmail({ tenant, ownerName: cleanOwner, email, setupUrl });

    await logAudit({ req, tenantId: tenant._id, action: 'SUPER_ADMIN_CREATED_CAFE', resourceType: 'Tenant', resourceId: tenant._id, details: { cafeId, email } });

    return res.status(201).json({
      success: true,
      message: emailRes.ok
        ? `Cafe ${cleanName} created & invitation email sent!`
        : `Cafe ${cleanName} created! Share the secure setup link with the owner (email provider: ${emailRes.status}).`,
      tenant,
      owner: { id: owner._id, name: owner.name, email: owner.email, accountStatus: owner.accountStatus },
      setupUrl,
      emailStatus: emailRes.status,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCafeDetail(req, res, next) {
  try {
    const tenant = await Tenant.findById(req.params.id);
    if (!tenant) return res.status(404).json({ success: false, message: 'Cafe not found.' });

    const [settings, owners, subscriptions, payments, customersCount, productsCount, categoriesCount] = await Promise.all([
      CafeSettings.findOne({ tenantId: tenant._id }),
      User.find({ tenantId: tenant._id }).select('name email role accountStatus isActive lastLoginAt createdAt'),
      Subscription.find({ tenantId: tenant._id }).sort({ createdAt: -1 }),
      Payment.find({ tenantId: tenant._id }).sort({ createdAt: -1 }),
      Customer.countDocuments({ tenantId: tenant._id }),
      Product.countDocuments({ tenantId: tenant._id, isArchived: false }),
      MenuCategory.countDocuments({ tenantId: tenant._id }),
    ]);

    res.json({
      success: true,
      cafe: tenant,
      settings,
      users: owners,
      subscriptions,
      payments,
      usage: { customersCount, productsCount, categoriesCount },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCafeAction(req, res, next) {
  try {
    const tenant = await Tenant.findById(req.params.id);
    if (!tenant) return res.status(404).json({ success: false, message: 'Cafe not found.' });

    const { action, planSlug, extendDays, name, city, state, address, customDomain, notes } = req.body || {};

    if (action === 'suspend') {
      tenant.status = 'SUSPENDED';
      await User.updateMany({ tenantId: tenant._id }, { $set: { accountStatus: 'SUSPENDED', isActive: false } });
      sendSubscriptionEmail({ tenant, email: tenant.ownerEmail, type: 'ACCOUNT_SUSPENDED', subject: `${tenant.name} account suspended`, title: 'Account Suspended', bodyHtml: '<p>Your NEXORA cafe account has been suspended by platform administration. Please contact support.</p>' }).catch(() => {});
    } else if (action === 'activate' || action === 'reactivate') {
      tenant.status = 'ACTIVE';
      await User.updateMany({ tenantId: tenant._id }, { $set: { accountStatus: 'ACTIVE', isActive: true } });
      sendSubscriptionEmail({ tenant, email: tenant.ownerEmail, type: 'ACCOUNT_REACTIVATED', subject: `${tenant.name} account reactivated`, title: 'Account Reactivated! ☕', bodyHtml: '<p>Your NEXORA cafe account is active again. Welcome back!</p>' }).catch(() => {});
    } else if (action === 'grant_trial') {
      const days = Math.min(90, Math.max(1, Number(extendDays) || 14));
      tenant.status = 'TRIAL';
      tenant.trialEndsAt = new Date(Date.now() + days * 86400000);
      tenant.subscriptionEndsAt = tenant.trialEndsAt;
    } else if (action === 'grant_complimentary') {
      const days = Math.min(3650, Math.max(1, Number(extendDays) || 30));
      tenant.status = 'ACTIVE';
      tenant.isComplimentary = true;
      tenant.subscriptionEndsAt = new Date(Date.now() + days * 86400000);
    } else if (action === 'extend_subscription') {
      const days = Math.min(3650, Math.max(1, Number(extendDays) || 30));
      const base = tenant.subscriptionEndsAt && tenant.subscriptionEndsAt > new Date() ? tenant.subscriptionEndsAt : new Date();
      tenant.subscriptionEndsAt = new Date(base.getTime() + days * 86400000);
      if (tenant.status === 'EXPIRED' || tenant.status === 'GRACE_PERIOD') tenant.status = 'ACTIVE';
    } else if (action === 'change_plan' && ['starter', 'professional', 'premium'].includes(planSlug)) {
      tenant.currentPlanSlug = planSlug;
    } else if (action === 'resend_invite') {
      const owner = await User.findOne({ tenantId: tenant._id, role: 'owner' });
      if (!owner) return res.status(404).json({ success: false, message: 'Owner user not found.' });
      const { raw, hash } = generateSecureToken();
      owner.inviteTokenHash = hash;
      owner.inviteExpiresAt = new Date(Date.now() + 48 * 3600 * 1000);
      owner.accountStatus = 'PENDING_SETUP';
      await owner.save();
      const setupUrl = `${env.PUBLIC_APP_URL}/activate-account?token=${raw}`;
      const mail = await sendOwnerInviteEmail({ tenant, ownerName: owner.name, email: owner.email, setupUrl });
      return res.json({ success: true, message: `Invitation generated (email: ${mail.status}).`, setupUrl, emailStatus: mail.status });
    } else if (action === 'reset_owner_password') {
      const owner = await User.findOne({ tenantId: tenant._id, role: 'owner' });
      if (!owner) return res.status(404).json({ success: false, message: 'Owner user not found.' });
      const { raw, hash } = generateSecureToken();
      owner.resetTokenHash = hash;
      owner.resetExpiresAt = new Date(Date.now() + 3600 * 1000);
      await owner.save();
      const resetUrl = `${env.PUBLIC_APP_URL}/reset-password?token=${raw}`;
      const mail = await sendPasswordResetEmail({ tenantId: tenant._id, name: owner.name, email: owner.email, resetUrl });
      return res.json({ success: true, message: `Password reset link generated (email: ${mail.status}).`, resetUrl, emailStatus: mail.status });
    } else {
      if (name) tenant.name = cleanString(name);
      if (city !== undefined) tenant.city = cleanString(city);
      if (state !== undefined) tenant.state = cleanString(state);
      if (address !== undefined) tenant.address = cleanString(address);
      if (notes !== undefined) tenant.notes = cleanString(notes);
      if (customDomain !== undefined) tenant.customDomain = customDomain ? String(customDomain).toLowerCase().trim() : undefined;
      if (planSlug && ['starter', 'professional', 'premium'].includes(planSlug)) tenant.currentPlanSlug = planSlug;
    }

    await tenant.save();
    await logAudit({ req, tenantId: tenant._id, action: `SUPER_ADMIN_CAFE_${String(action || 'UPDATE').toUpperCase()}`, resourceType: 'Tenant', resourceId: tenant._id });

    res.json({ success: true, message: 'Cafe updated successfully.', cafe: tenant });
  } catch (err) {
    next(err);
  }
}

export async function deleteCafe(req, res, next) {
  try {
    const tenant = await Tenant.findById(req.params.id);
    if (!tenant) return res.status(404).json({ success: false, message: 'Cafe not found.' });
    if (tenant.slug === 'nexora-cafe') {
      return res.status(400).json({ success: false, message: 'Flagship NEXORA CAFE tenant cannot be deleted.' });
    }

    await Promise.all([
      User.deleteMany({ tenantId: tenant._id }),
      MenuCategory.deleteMany({ tenantId: tenant._id }),
      Product.deleteMany({ tenantId: tenant._id }),
      Customer.deleteMany({ tenantId: tenant._id }),
      CafeSettings.deleteMany({ tenantId: tenant._id }),
      Campaign.deleteMany({ tenantId: tenant._id }),
      Subscription.deleteMany({ tenantId: tenant._id }),
      Tenant.deleteOne({ _id: tenant._id }),
    ]);

    await logAudit({ req, action: 'SUPER_ADMIN_DELETED_CAFE', resourceType: 'Tenant', resourceId: tenant._id, details: { cafeId: tenant.cafeId, name: tenant.name } });
    res.json({ success: true, message: `Cafe ${tenant.name} deleted permanently.` });
  } catch (err) {
    next(err);
  }
}

export async function listPlans(_req, res, next) {
  try {
    const plans = await SubscriptionPlan.find().sort({ sortOrder: 1 });
    res.json({ success: true, plans });
  } catch (err) {
    next(err);
  }
}

export async function updatePlan(req, res, next) {
  try {
    const plan = await SubscriptionPlan.findOne({ slug: req.params.slug });
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

    const { name, tagline, pricing, gstRate, trialDays, features, limits, isPopular, isActive } = req.body || {};
    if (name) plan.name = cleanString(name);
    if (tagline !== undefined) plan.tagline = cleanString(tagline);
    if (pricing) plan.pricing = { ...plan.pricing.toObject(), ...pricing };
    if (gstRate !== undefined) plan.gstRate = Number(gstRate);
    if (trialDays !== undefined) plan.trialDays = Number(trialDays);
    if (Array.isArray(features)) plan.features = features.map((f) => cleanString(f)).filter(Boolean);
    if (limits) plan.limits = { ...plan.limits.toObject(), ...limits };
    if (typeof isPopular === 'boolean') plan.isPopular = isPopular;
    if (typeof isActive === 'boolean') plan.isActive = isActive;

    await plan.save();
    await logAudit({ req, action: 'SUPER_ADMIN_UPDATED_PLAN', resourceType: 'SubscriptionPlan', resourceId: plan.slug });
    res.json({ success: true, message: `${plan.name} plan updated.`, plan });
  } catch (err) {
    next(err);
  }
}

export async function listSubscriptions(_req, res, next) {
  try {
    const subs = await Subscription.find().populate('tenantId', 'cafeId name slug ownerEmail status').sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, subscriptions: subs });
  } catch (err) {
    next(err);
  }
}

export async function listPayments(_req, res, next) {
  try {
    const [payments, invoices] = await Promise.all([
      Payment.find().populate('tenantId', 'cafeId name ownerEmail').sort({ createdAt: -1 }).limit(200),
      Invoice.find().sort({ createdAt: -1 }).limit(200),
    ]);
    res.json({ success: true, payments, invoices });
  } catch (err) {
    next(err);
  }
}

export async function listPlatformUsers(_req, res, next) {
  try {
    const users = await User.find().populate('tenantId', 'cafeId name slug').sort({ createdAt: -1 }).limit(300);
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

export async function listEmailLogs(_req, res, next) {
  try {
    const logs = await EmailLog.find().populate('tenantId', 'cafeId name').sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
}

export async function listAuditLogs(_req, res, next) {
  try {
    const logs = await AuditLog.find().populate('tenantId', 'cafeId name').sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, logs });
  } catch (err) {
    next(err);
  }
}
