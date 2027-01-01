import { MenuCategory, Product } from '../models/menu.js';
import { CafeSettings, Campaign, Coupon, WhatsAppIntegration, GoogleIntegration } from '../models/saasEntities.js';
import { Customer } from '../models/Customer.js';
import { User } from '../models/User.js';
import { SubscriptionPlan, Subscription, Payment, Invoice } from '../models/billing.js';
import { Tenant } from '../models/Tenant.js';
import { encryptSecret } from '../utils/cryptoBox.js';
import { cleanString, validateProbabilities } from '../utils/validators.js';
import { csvEscape, formatISTDate, formatDisplayDate } from '../utils/formatters.js';
import { env } from '../config/env.js';
import { logAudit } from '../services/auditService.js';

function slugify(text) {
  return String(text || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
}

// Helper to guarantee strict tenant scoping on every query
function getTenantId(req) {
  if (!req.tenantId) {
    throw Object.assign(new Error('Tenant context required.'), { statusCode: 403 });
  }
  return req.tenantId;
}

export async function getTenantDashboardOverview(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const [
      tenant,
      settings,
      campaign,
      plan,
      totalCustomers,
      totalSpins,
      totalCoupons,
      redeemedCoupons,
      totalCategories,
      totalProducts,
      waIntegration,
      googleIntegration,
      recentCustomers,
      discountAgg,
      birthdayList,
    ] = await Promise.all([
      Tenant.findById(tenantId),
      CafeSettings.findOne({ tenantId }),
      Campaign.findOne({ tenantId, slug: 'default-spin' }),
      SubscriptionPlan.findOne({ slug: req.tenant?.currentPlanSlug || 'starter' }),
      Customer.countDocuments({ tenantId }),
      Customer.countDocuments({ tenantId, hasSpun: true }),
      Customer.countDocuments({ tenantId, couponCode: { $ne: null } }),
      Customer.countDocuments({ tenantId, couponStatus: 'REDEEMED' }),
      MenuCategory.countDocuments({ tenantId }),
      Product.countDocuments({ tenantId, isArchived: false }),
      WhatsAppIntegration.findOne({ tenantId }),
      GoogleIntegration.findOne({ tenantId }),
      Customer.find({ tenantId }).sort({ createdAt: -1 }).limit(8).select('customerId fullName mobileNumber winningDiscount couponCode couponStatus createdAt'),
      Customer.aggregate([
        { $match: { tenantId, hasSpun: true, winningDiscount: { $ne: null } } },
        { $group: { _id: '$winningDiscount', count: { $sum: 1 } } },
      ]),
      Customer.find({ tenantId }).select('fullName mobileNumber dateOfBirth').limit(50),
    ]);

    const currentMonth = new Date().getUTCMonth();
    const birthdaysThisMonth = birthdayList.filter(
      (c) => c.dateOfBirth && new Date(c.dateOfBirth).getUTCMonth() === currentMonth
    );

    res.json({
      success: true,
      tenant,
      settings,
      campaign,
      plan,
      stats: {
        totalCustomers,
        totalSpins,
        totalCoupons,
        redeemedCoupons,
        totalCategories,
        totalProducts,
        activeCampaigns: campaign?.isEnabled ? 1 : 0,
        discountDistribution: [0, 2, 3, 5, 7, 10].map((d) => ({
          discount: d,
          label: `${d}%`,
          count: discountAgg.find((a) => a._id === d)?.count || 0,
        })),
        whatsappStatus: waIntegration?.enabled ? waIntegration.lastStatus : (env.WHATSAPP.ENABLED ? 'PLATFORM_CONNECTED' : 'NOT_CONFIGURED'),
        googleSheetsStatus: googleIntegration?.connected ? 'CONNECTED' : (env.GOOGLE_SHEETS.ENABLED ? 'PLATFORM_CONNECTED' : 'DISCONNECTED'),
        recentCustomers,
        birthdaysThisMonth,
      },
      urls: {
        cafeUrl: `${env.PUBLIC_APP_URL}/cafe/${tenant?.slug}`,
        menuUrl: `${env.PUBLIC_APP_URL}/cafe/${tenant?.slug}/menu`,
        spinUrl: `${env.PUBLIC_APP_URL}/cafe/${tenant?.slug}/spin`,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ==================== MENU CATEGORIES ====================
export async function listCategories(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const categories = await MenuCategory.find({ tenantId }).sort({ sortOrder: 1, name: 1 });
    const counts = await Product.aggregate([
      { $match: { tenantId, isArchived: false } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const map = new Map(counts.map((c) => [String(c._id), c.count]));
    res.json({
      success: true,
      categories: categories.map((c) => ({ ...c.toObject(), productsCount: map.get(String(c._id)) || 0 })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const name = cleanString(req.body?.name);
    if (!name || name.length < 2) return res.status(400).json({ success: false, message: 'Category name is required.' });
    const slug = slugify(name);
    const exists = await MenuCategory.findOne({ tenantId, slug });
    if (exists) return res.status(409).json({ success: false, message: 'Category already exists.' });

    const count = await MenuCategory.countDocuments({ tenantId });
    const cat = await MenuCategory.create({
      tenantId,
      name,
      slug,
      description: cleanString(req.body?.description || ''),
      icon: cleanString(req.body?.icon || 'utensils'),
      imageUrl: String(req.body?.imageUrl || '').trim(),
      sortOrder: count,
      isActive: req.body?.isActive !== false,
    });
    res.status(201).json({ success: true, category: cat });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const cat = await MenuCategory.findOne({ _id: req.params.id, tenantId });
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found.' });
    if (req.body?.name) {
      cat.name = cleanString(req.body.name);
      cat.slug = slugify(cat.name);
    }
    if (req.body?.description !== undefined) cat.description = cleanString(req.body.description);
    if (req.body?.isActive !== undefined) cat.isActive = Boolean(req.body.isActive);
    if (req.body?.sortOrder !== undefined) cat.sortOrder = Number(req.body.sortOrder) || 0;
    await cat.save();
    res.json({ success: true, category: cat });
  } catch (err) {
    next(err);
  }
}

export async function reorderCategories(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const ids = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    await Promise.all(
      ids.map((id, idx) => MenuCategory.updateOne({ _id: id, tenantId }, { $set: { sortOrder: idx } }))
    );
    res.json({ success: true, message: 'Categories reordered.' });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const cat = await MenuCategory.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found.' });
    await Product.updateMany({ tenantId, categoryId: cat._id }, { $set: { isArchived: true } });
    res.json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
}

// ==================== PRODUCTS ====================
export async function listProducts(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const filter = { tenantId };
    if (req.query.includeArchived !== 'true') filter.isArchived = false;
    if (req.query.categoryId && req.query.categoryId !== 'ALL') filter.categoryId = req.query.categoryId;
    if (req.query.foodType && req.query.foodType !== 'ALL') filter.foodType = req.query.foodType;
    if (req.query.search) {
      const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { description: rx }];
    }
    const products = await Product.find(filter).populate('categoryId', 'name slug').sort({ sortOrder: 1, createdAt: -1 });
    res.json({ success: true, products });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const {
      name, description = '', categoryId, price, originalPrice = null,
      foodType = 'veg', variants = [], addons = [], imageUrl = '',
      preparationTime = 10, isAvailable = true, isFeatured = false,
      isBestseller = false, isSpecialOffer = false,
    } = req.body || {};

    if (!cleanString(name) || !categoryId || !Number.isFinite(Number(price))) {
      return res.status(400).json({ success: false, message: 'Name, category, and selling price are required.' });
    }
    const cat = await MenuCategory.findOne({ _id: categoryId, tenantId });
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found for your cafe.' });

    const count = await Product.countDocuments({ tenantId });
    const product = await Product.create({
      tenantId,
      categoryId: cat._id,
      name: cleanString(name),
      description: cleanString(description),
      imageUrl: String(imageUrl || '').trim(),
      price: Math.max(0, Number(price)),
      originalPrice: originalPrice ? Math.max(0, Number(originalPrice)) : null,
      foodType: ['veg', 'non_veg', 'vegan', 'egg'].includes(foodType) ? foodType : 'veg',
      variants: Array.isArray(variants) ? variants.map((v) => ({ name: cleanString(v.name), price: Math.max(0, Number(v.price) || 0) })).filter((v) => v.name) : [],
      addons: Array.isArray(addons) ? addons.map((a) => ({ name: cleanString(a.name), price: Math.max(0, Number(a.price) || 0) })).filter((a) => a.name) : [],
      preparationTime: Math.min(180, Math.max(0, Number(preparationTime) || 10)),
      isAvailable: Boolean(isAvailable),
      isFeatured: Boolean(isFeatured),
      isBestseller: Boolean(isBestseller),
      isSpecialOffer: Boolean(isSpecialOffer),
      sortOrder: count,
    });
    res.status(201).json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const product = await Product.findOne({ _id: req.params.id, tenantId });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

    const b = req.body || {};
    if (b.name !== undefined) product.name = cleanString(b.name);
    if (b.description !== undefined) product.description = cleanString(b.description);
    if (b.imageUrl !== undefined) product.imageUrl = String(b.imageUrl || '').trim();
    if (b.categoryId) {
      const cat = await MenuCategory.findOne({ _id: b.categoryId, tenantId });
      if (!cat) return res.status(404).json({ success: false, message: 'Category not found.' });
      product.categoryId = cat._id;
    }
    if (b.price !== undefined) product.price = Math.max(0, Number(b.price) || 0);
    if (b.originalPrice !== undefined) product.originalPrice = b.originalPrice ? Math.max(0, Number(b.originalPrice)) : null;
    if (b.foodType && ['veg', 'non_veg', 'vegan', 'egg'].includes(b.foodType)) product.foodType = b.foodType;
    if (Array.isArray(b.variants)) {
      product.variants = b.variants.map((v) => ({ name: cleanString(v.name), price: Math.max(0, Number(v.price) || 0) })).filter((v) => v.name);
    }
    if (Array.isArray(b.addons)) {
      product.addons = b.addons.map((a) => ({ name: cleanString(a.name), price: Math.max(0, Number(a.price) || 0) })).filter((a) => a.name);
    }
    if (b.preparationTime !== undefined) product.preparationTime = Math.min(180, Math.max(0, Number(b.preparationTime) || 10));
    if (typeof b.isAvailable === 'boolean') product.isAvailable = b.isAvailable;
    if (typeof b.isArchived === 'boolean') product.isArchived = b.isArchived;
    if (typeof b.isFeatured === 'boolean') product.isFeatured = b.isFeatured;
    if (typeof b.isBestseller === 'boolean') product.isBestseller = b.isBestseller;
    if (typeof b.isSpecialOffer === 'boolean') product.isSpecialOffer = b.isSpecialOffer;

    await product.save();
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
}

export async function duplicateProduct(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const orig = await Product.findOne({ _id: req.params.id, tenantId });
    if (!orig) return res.status(404).json({ success: false, message: 'Product not found.' });
    const copy = await Product.create({
      ...orig.toObject(),
      _id: undefined,
      name: `${orig.name} (Copy)`,
      createdAt: undefined,
      updatedAt: undefined,
    });
    res.status(201).json({ success: true, product: copy });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const deleted = await Product.findOneAndDelete({ _id: req.params.id, tenantId });
    if (!deleted) return res.status(404).json({ success: false, message: 'Product not found.' });
    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function reorderProducts(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const ids = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    await Promise.all(ids.map((id, idx) => Product.updateOne({ _id: id, tenantId }, { $set: { sortOrder: idx } })));
    res.json({ success: true, message: 'Products reordered.' });
  } catch (err) {
    next(err);
  }
}

export async function bulkImportProductsCsv(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const rows = Array.isArray(req.body?.products) ? req.body.products : [];
    if (rows.length === 0) return res.status(400).json({ success: false, message: 'No product rows provided.' });

    const cats = await MenuCategory.find({ tenantId });
    const catMap = new Map(cats.map((c) => [c.name.toLowerCase(), c._id]));
    let createdCount = 0;

    for (const r of rows.slice(0, 500)) {
      const name = cleanString(r.name);
      const price = Number(r.price);
      if (!name || !Number.isFinite(price)) continue;

      const catName = cleanString(r.category || 'Snacks');
      let catId = catMap.get(catName.toLowerCase());
      if (!catId) {
        const createdCat = await MenuCategory.create({ tenantId, name: catName, slug: slugify(catName), sortOrder: catMap.size });
        catId = createdCat._id;
        catMap.set(catName.toLowerCase(), catId);
      }

      await Product.create({
        tenantId,
        categoryId: catId,
        name,
        description: cleanString(r.description || ''),
        price: Math.max(0, price),
        foodType: ['veg', 'non_veg', 'vegan', 'egg'].includes(r.foodType) ? r.foodType : 'veg',
        isAvailable: true,
      });
      createdCount += 1;
    }

    res.json({ success: true, message: `Imported ${createdCount} product(s).`, createdCount });
  } catch (err) {
    next(err);
  }
}

export async function bulkUpdatePrices(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const percentChange = Number(req.body?.percentChange);
    const categoryId = req.body?.categoryId || null;
    if (!Number.isFinite(percentChange) || percentChange < -50 || percentChange > 200) {
      return res.status(400).json({ success: false, message: 'Percent change must be between -50% and +200%.' });
    }

    const filter = { tenantId, isArchived: false, ...(categoryId && categoryId !== 'ALL' ? { categoryId } : {}) };
    const items = await Product.find(filter);
    const factor = 1 + percentChange / 100;

    await Promise.all(
      items.map((p) => {
        p.price = Math.max(1, Math.round(p.price * factor));
        if (Array.isArray(p.variants)) {
          p.variants = p.variants.map((v) => ({ ...v.toObject(), price: Math.max(1, Math.round(v.price * factor)) }));
        }
        return p.save();
      })
    );

    res.json({ success: true, message: `Updated prices for ${items.length} product(s).`, updatedCount: items.length });
  } catch (err) {
    next(err);
  }
}

export async function uploadImageAsset(req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image file provided.' });
  }
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(req.file.mimetype)) {
    return res.status(400).json({ success: false, message: 'Only JPG, PNG, and WEBP images are allowed.' });
  }
  if (req.file.size > 2 * 1024 * 1024) {
    return res.status(400).json({ success: false, message: 'Image must be under 2 MB.' });
  }
  const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  res.json({ success: true, imageUrl: dataUrl });
}

// ==================== CUSTOMERS, COUPONS & CAMPAIGN ====================
export async function listTenantCustomers(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const filter = { tenantId };
    if (req.query.search) {
      const rx = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ fullName: rx }, { mobileNumber: rx }, { couponCode: rx }, { customerId: rx }];
    }
    const customers = await Customer.find(filter).sort({ createdAt: -1 }).limit(300);
    res.json({ success: true, customers });
  } catch (err) {
    next(err);
  }
}

export async function exportTenantCustomersCsv(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const customers = await Customer.find({ tenantId }).sort({ createdAt: -1 }).limit(10000);
    const headers = ['Customer ID', 'Name', 'Mobile', 'Date', 'Discount', 'Coupon', 'Status', 'Expiry', 'WhatsApp'];
    const lines = [headers.map(csvEscape).join(',')];
    for (const c of customers) {
      lines.push([c.customerId, c.fullName, c.mobileNumber, formatISTDate(c.createdAt), c.winningDiscount ?? '', c.couponCode || '', c.couponStatus, c.couponExpiry ? formatDisplayDate(c.couponExpiry) : '', c.whatsappStatus].map(csvEscape).join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="customers-${req.tenant?.slug || 'cafe'}.csv"`);
    res.send(lines.join('\r\n'));
  } catch (err) {
    next(err);
  }
}

export async function getTenantCampaign(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const campaign = await Campaign.findOne({ tenantId, slug: 'default-spin' });
    res.json({ success: true, campaign });
  } catch (err) {
    next(err);
  }
}

export async function updateTenantCampaign(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const campaign = await Campaign.findOne({ tenantId, slug: 'default-spin' });
    if (!campaign) return res.status(404).json({ success: false, message: 'Campaign not found.' });

    const { name, description, isEnabled, maxDiscount, couponExpiryDays, minPurchaseAmount, oneSpinPerCustomer, redemptionRules, probabilities, wheelColors } = req.body || {};
    if (name) campaign.name = cleanString(name);
    if (description !== undefined) campaign.description = cleanString(description);
    if (typeof isEnabled === 'boolean') campaign.isEnabled = isEnabled;
    if (maxDiscount !== undefined) campaign.maxDiscount = Math.min(25, Math.max(0, Number(maxDiscount) || 10));
    if (couponExpiryDays !== undefined) campaign.couponExpiryDays = Math.min(365, Math.max(1, Number(couponExpiryDays) || 14));
    if (minPurchaseAmount !== undefined) campaign.minPurchaseAmount = Math.max(0, Number(minPurchaseAmount) || 0);
    if (typeof oneSpinPerCustomer === 'boolean') campaign.oneSpinPerCustomer = oneSpinPerCustomer;
    if (redemptionRules !== undefined) campaign.redemptionRules = cleanString(redemptionRules);
    if (wheelColors) campaign.wheelColors = { ...campaign.wheelColors.toObject(), ...wheelColors };
    if (probabilities !== undefined) {
      const check = validateProbabilities(probabilities);
      if (!check.valid) return res.status(400).json({ success: false, message: check.error });
      campaign.probabilities = check.probabilities;
    }

    await campaign.save();
    res.json({ success: true, message: 'Campaign updated.', campaign });
  } catch (err) {
    next(err);
  }
}

// ==================== WEBSITE CUSTOMIZATION ====================
export async function getCafeWebsiteSettings(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const [settings, tenant] = await Promise.all([
      CafeSettings.findOne({ tenantId }),
      Tenant.findById(tenantId),
    ]);
    res.json({ success: true, settings, tenant });
  } catch (err) {
    next(err);
  }
}

export async function updateCafeWebsiteSettings(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const settings = await CafeSettings.findOne({ tenantId });
    if (!settings) return res.status(404).json({ success: false, message: 'Settings not found.' });

    const b = req.body || {};
    const fields = ['cafeName', 'tagline', 'aboutUs', 'description', 'logoUrl', 'coverImageUrl', 'contactNumber', 'whatsappNumber', 'email', 'address', 'googleMapsUrl', 'openingHours', 'footerText', 'gstNumber', 'themeTemplate', 'menuLayout'];
    for (const f of fields) {
      if (b[f] !== undefined) settings[f] = typeof b[f] === 'string' ? b[f].trim() : b[f];
    }
    if (typeof b.onlineOrderingEnabled === 'boolean') settings.onlineOrderingEnabled = b.onlineOrderingEnabled;
    if (b.socialLinks) settings.socialLinks = { ...settings.socialLinks.toObject(), ...b.socialLinks };
    if (b.brandColors) settings.brandColors = { ...settings.brandColors.toObject(), ...b.brandColors };
    if (Array.isArray(b.tables)) settings.tables = b.tables.filter((t) => t.tableNumber);

    await settings.save();
    if (b.cafeName) await Tenant.updateOne({ _id: tenantId }, { $set: { name: cleanString(b.cafeName) } });
    res.json({ success: true, message: 'Website settings saved.', settings });
  } catch (err) {
    next(err);
  }
}

// ==================== STAFF MANAGEMENT ====================
export async function listTenantStaff(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const staff = await User.find({ tenantId }).select('name email mobile role permissions accountStatus isActive lastLoginAt createdAt').sort({ createdAt: -1 });
    res.json({ success: true, staff });
  } catch (err) {
    next(err);
  }
}

export async function createTenantStaff(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const name = cleanString(req.body?.name);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'manager' ? 'manager' : 'staff';

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Valid name, email, and password (min 8 chars) are required.' });
    }
    if (await User.exists({ email })) {
      return res.status(409).json({ success: false, message: 'Email already exists.' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      tenantId,
      name,
      email,
      passwordHash,
      role,
      permissions: role === 'manager' ? ['menu.*', 'customers.*', 'coupons.*', 'campaigns.*'] : ['coupons.verify', 'coupons.redeem'],
      isActive: true,
      emailVerified: true,
      accountStatus: 'ACTIVE',
    });

    await logAudit({ req, tenantId, action: 'TENANT_STAFF_CREATED', resourceType: 'User', resourceId: user._id, details: { role, email } });
    res.status(201).json({ success: true, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
}

// ==================== PER-TENANT INTEGRATIONS ====================
export async function getTenantIntegrations(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const [wa, google] = await Promise.all([
      WhatsAppIntegration.findOne({ tenantId }),
      GoogleIntegration.findOne({ tenantId }),
    ]);
    res.json({
      success: true,
      whatsapp: wa || { enabled: false, provider: 'meta', lastStatus: 'NOT_CONFIGURED' },
      google: google || { connected: false, lastStatus: 'DISCONNECTED' },
      oauthConfigured: Boolean(env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET),
    });
  } catch (err) {
    next(err);
  }
}

export async function saveTenantWhatsApp(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const b = req.body || {};
    const update = {
      tenantId,
      enabled: Boolean(b.enabled),
      provider: ['meta', 'twilio', 'aisensy', 'interakt'].includes(b.provider) ? b.provider : 'meta',
      phoneNumberId: String(b.phoneNumberId || '').trim(),
      businessAccountId: String(b.businessAccountId || '').trim(),
      templateName: String(b.templateName || 'nexora_spin_reward').trim(),
      templateLanguage: String(b.templateLanguage || 'en').trim(),
      twilioAccountSid: String(b.twilioAccountSid || '').trim(),
      twilioFromNumber: String(b.twilioFromNumber || '').trim(),
      twilioContentSid: String(b.twilioContentSid || '').trim(),
      campaignName: String(b.campaignName || '').trim(),
      cafeWhatsAppNumber: String(b.cafeWhatsAppNumber || '').replace(/\D/g, ''),
      lastStatus: b.enabled ? 'CONNECTED' : 'NOT_CONFIGURED',
    };
    if (b.accessToken) update.accessTokenEncrypted = encryptSecret(b.accessToken);
    if (b.twilioAuthToken) update.twilioAuthTokenEncrypted = encryptSecret(b.twilioAuthToken);
    if (b.apiKey) update.apiKeyEncrypted = encryptSecret(b.apiKey);

    const doc = await WhatsAppIntegration.findOneAndUpdate({ tenantId }, { $set: update }, { new: true, upsert: true });
    res.json({ success: true, message: 'WhatsApp integration saved securely (encrypted at rest).', whatsapp: doc });
  } catch (err) {
    next(err);
  }
}

export async function saveTenantGoogleSheet(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const { spreadsheetId = '', sheetName = 'Customers', disconnect = false } = req.body || {};
    if (disconnect) {
      await GoogleIntegration.findOneAndUpdate(
        { tenantId },
        { $set: { connected: false, lastStatus: 'DISCONNECTED', accessTokenEncrypted: '', refreshTokenEncrypted: '' } },
        { upsert: true }
      );
      return res.json({ success: true, message: 'Google Sheets disconnected.' });
    }
    const cleanMatch = String(spreadsheetId).match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    const cleanId = cleanMatch ? cleanMatch[1] : String(spreadsheetId).trim();
    const doc = await GoogleIntegration.findOneAndUpdate(
      { tenantId },
      { $set: { tenantId, spreadsheetId: cleanId, sheetName: cleanString(sheetName) || 'Customers', connected: Boolean(cleanId), lastStatus: cleanId ? 'CONNECTED' : 'DISCONNECTED' } },
      { new: true, upsert: true }
    );
    res.json({ success: true, message: 'Google Sheet configuration updated.', google: doc });
  } catch (err) {
    next(err);
  }
}

export async function getTenantBilling(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const [tenant, plans, subscriptions, payments, invoices] = await Promise.all([
      Tenant.findById(tenantId),
      SubscriptionPlan.find({ isActive: true }).sort({ sortOrder: 1 }),
      Subscription.find({ tenantId }).sort({ createdAt: -1 }),
      Payment.find({ tenantId }).sort({ createdAt: -1 }),
      Invoice.find({ tenantId }).sort({ createdAt: -1 }),
    ]);
    res.json({
      success: true,
      tenant,
      plans,
      subscriptions,
      payments,
      invoices,
      razorpayConfigured: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
      razorpayKeyId: env.RAZORPAY_KEY_ID || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function regenerateQrVersion(req, res, next) {
  try {
    const tenantId = getTenantId(req);
    const tenant = await Tenant.findByIdAndUpdate(tenantId, { $inc: { qrVersion: 1 } }, { new: true });
    res.json({ success: true, qrVersion: tenant.qrVersion, message: 'QR version regenerated.' });
  } catch (err) {
    next(err);
  }
}
