import crypto from 'node:crypto';
import { CafeSettings, Campaign, Coupon, SpinResult } from '../models/saasEntities.js';
import { MenuCategory, Product } from '../models/menu.js';
import { Customer, getNextCustomerId } from '../models/Customer.js';
import { SubscriptionPlan } from '../models/billing.js';
import { validateRegistrationInput } from '../utils/validators.js';
import { serializePublicCustomer } from '../utils/formatters.js';
import { selectWeightedReward } from '../services/rewardEngine.js';
import { generateUniqueCouponCode, computeExpiryDate } from '../services/couponService.js';
import { signCustomerToken, setCustomerCookie } from '../middleware/customerSession.js';

export async function getPublicCafeStorefront(req, res, next) {
  try {
    const tenant = req.publicTenant;
    const [settings, campaign, categoriesCount, productsCount] = await Promise.all([
      CafeSettings.findOne({ tenantId: tenant._id }),
      Campaign.findOne({ tenantId: tenant._id, slug: 'default-spin' }),
      MenuCategory.countDocuments({ tenantId: tenant._id, isActive: true }),
      Product.countDocuments({ tenantId: tenant._id, isArchived: false }),
    ]);

    res.json({
      success: true,
      cafe: {
        id: tenant._id,
        cafeId: tenant.cafeId,
        name: settings?.cafeName || tenant.name,
        slug: tenant.slug,
        status: tenant.status,
        tagline: settings?.tagline || '',
        aboutUs: settings?.aboutUs || '',
        description: settings?.description || '',
        logoUrl: settings?.logoUrl || '',
        coverImageUrl: settings?.coverImageUrl || '/images/hero-cafe.jpg',
        contactNumber: settings?.contactNumber || tenant.ownerMobile,
        whatsappNumber: settings?.whatsappNumber || '',
        email: settings?.email || tenant.ownerEmail,
        address: settings?.address || [tenant.address, tenant.city, tenant.state].filter(Boolean).join(', '),
        googleMapsUrl: settings?.googleMapsUrl || '',
        openingHours: settings?.openingHours || '',
        socialLinks: settings?.socialLinks || {},
        brandColors: settings?.brandColors || {},
        themeTemplate: settings?.themeTemplate || 'espresso-luxe',
        menuLayout: settings?.menuLayout || 'grid',
        onlineOrderingEnabled: Boolean(settings?.onlineOrderingEnabled),
        footerText: settings?.footerText || '',
        stats: { categoriesCount, productsCount },
      },
      campaign: campaign
        ? {
            enabled: campaign.isEnabled,
            name: campaign.name,
            description: campaign.description,
            maxDiscount: campaign.maxDiscount,
            couponExpiryDays: campaign.couponExpiryDays,
            minPurchaseAmount: campaign.minPurchaseAmount,
            segments: (campaign.probabilities || []).map((p) => ({
              discount: p.discount,
              label: p.label,
            })),
          }
        : null,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicCafeMenu(req, res, next) {
  try {
    const tenant = req.publicTenant;
    const search = String(req.query.search || '').trim();
    const categoryId = req.query.categoryId || null;
    const foodType = req.query.foodType || null;

    const filter = { tenantId: tenant._id, isArchived: false };
    if (categoryId) filter.categoryId = categoryId;
    if (['veg', 'non_veg', 'vegan', 'egg'].includes(foodType)) filter.foodType = foodType;
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ name: new RegExp(escaped, 'i') }, { description: new RegExp(escaped, 'i') }];
    }

    const [categories, products] = await Promise.all([
      MenuCategory.find({ tenantId: tenant._id, isActive: true }).sort({ sortOrder: 1, name: 1 }),
      Product.find(filter).sort({ sortOrder: 1, name: 1 }),
    ]);

    res.json({ success: true, categories, products });
  } catch (err) {
    next(err);
  }
}

export async function registerTenantCustomer(req, res, next) {
  try {
    const tenant = req.publicTenant;
    if (tenant.status === 'SUSPENDED') {
      return res.status(403).json({ success: false, message: 'This cafe campaign is currently unavailable.' });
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
    const existing = await Customer.findOne({ tenantId: tenant._id, mobileNumber });
    if (existing) {
      return res.status(409).json({
        success: false,
        code: 'DUPLICATE_MOBILE',
        message: 'This mobile number is already registered for this cafe.',
        hasSpun: existing.hasSpun,
      });
    }

    const customerId = await getNextCustomerId();
    const customer = await Customer.create({
      tenantId: tenant._id,
      customerId,
      fullName,
      mobileNumber,
      dateOfBirth,
      whatsappConsent,
      consentTimestamp: whatsappConsent ? new Date() : null,
      couponStatus: 'PENDING_SPIN',
      whatsappStatus: whatsappConsent ? 'PENDING' : 'NO_CONSENT',
      sheetsSyncStatus: 'PENDING',
      registrationIpHash: req.ip ? crypto.createHash('sha256').update(req.ip).digest('hex').slice(0, 16) : null,
    });

    const token = signCustomerToken(customer);
    setCustomerCookie(res, token);

    res.status(201).json({
      success: true,
      token,
      customer: serializePublicCustomer(customer),
    });
  } catch (err) {
    next(err);
  }
}

export async function spinForTenantCustomer(req, res, next) {
  try {
    const tenant = req.publicTenant;
    const customer = req.customer;

    // Strict tenant boundary check!
    if (String(customer.tenantId || '') !== String(tenant._id)) {
      return res.status(403).json({ success: false, message: 'Customer session belongs to a different cafe.' });
    }

    const campaign = await Campaign.findOne({ tenantId: tenant._id, slug: 'default-spin' });
    if (!campaign || !campaign.isEnabled) {
      return res.status(403).json({ success: false, message: 'Spin & Win is currently paused for this cafe.' });
    }

    if (customer.hasSpun) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_SPUN',
        message: 'You have already used your spin!',
        customer: serializePublicCustomer(customer),
      });
    }

    const reward = selectWeightedReward(campaign.probabilities);
    const clampedDiscount = Math.min(campaign.maxDiscount, reward.discount);
    const couponCode = await generateUniqueCouponCode();
    const couponExpiry = computeExpiryDate(campaign.couponExpiryDays);
    const couponStatus = clampedDiscount > 0 ? 'ACTIVE' : 'NO_DISCOUNT';

    const updated = await Customer.findOneAndUpdate(
      { _id: customer._id, tenantId: tenant._id, hasSpun: false },
      {
        $set: {
          hasSpun: true,
          spunAt: new Date(),
          winningDiscount: clampedDiscount,
          couponCode,
          couponStatus,
          couponExpiry,
          minPurchaseSnapshot: clampedDiscount > 0 ? campaign.minPurchaseAmount : 0,
          redemptionRulesSnapshot: campaign.redemptionRules,
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({ success: false, code: 'ALREADY_SPUN', message: 'Spin already recorded.' });
    }

    await Promise.all([
      SpinResult.create({
        tenantId: tenant._id,
        customerId: updated._id,
        campaignId: campaign._id,
        discountPercent: clampedDiscount,
        couponCode,
      }),
      Coupon.create({
        tenantId: tenant._id,
        customerId: updated._id,
        campaignId: campaign._id,
        code: couponCode,
        discountPercent: clampedDiscount,
        minPurchaseAmount: clampedDiscount > 0 ? campaign.minPurchaseAmount : 0,
        status: couponStatus,
        expiresAt: couponExpiry,
      }),
    ]);

    return res.json({
      success: true,
      spinResult: { discount: clampedDiscount, couponCode },
      customer: serializePublicCustomer(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicPlans(_req, res, next) {
  try {
    const plans = await SubscriptionPlan.find({ isActive: true }).sort({ sortOrder: 1 });
    res.json({ success: true, plans });
  } catch (err) {
    next(err);
  }
}
