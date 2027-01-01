import { Tenant } from '../models/Tenant.js';
import { User } from '../models/User.js';
import { Admin } from '../models/Admin.js';
import { Customer, Counter } from '../models/Customer.js';
import { Role, SubscriptionPlan, Subscription } from '../models/billing.js';
import { CafeSettings, Campaign } from '../models/saasEntities.js';
import { DEFAULT_PROBABILITIES } from '../models/Settings.js';
import { seedStarterCatalogForTenant } from './starterCatalog.js';
import { env } from '../config/env.js';

export const DEFAULT_ROLES = [
  {
    key: 'super_admin',
    label: 'Super Admin',
    description: 'Platform owner with full control over all cafes, plans, revenue, and system settings.',
    defaultPermissions: ['*'],
  },
  {
    key: 'owner',
    label: 'Cafe Owner',
    description: 'Full access to their own cafe website, menu, staff, billing, analytics, and integrations.',
    defaultPermissions: ['cafe.*', 'menu.*', 'customers.*', 'coupons.*', 'campaigns.*', 'staff.*', 'billing.*', 'integrations.*'],
  },
  {
    key: 'manager',
    label: 'Cafe Manager',
    description: 'Manages daily menu, customers, campaigns, coupons, and analytics.',
    defaultPermissions: ['menu.*', 'customers.*', 'coupons.*', 'campaigns.*', 'analytics.read'],
  },
  {
    key: 'staff',
    label: 'Staff / Barista',
    description: 'Verifies and redeems customer coupons and views menu availability.',
    defaultPermissions: ['coupons.verify', 'coupons.redeem', 'menu.read'],
  },
];

export const DEFAULT_PLANS = [
  {
    slug: 'starter',
    name: 'Starter',
    tagline: 'Everything to launch a modern QR digital menu cafe.',
    pricing: { monthly: 499, quarterly: 1399, half_yearly: 2699, yearly: 4999 },
    gstRate: 18,
    trialDays: 14,
    features: [
      'QR Digital Menu',
      'Menu Management (30+ Categories)',
      'Basic Cafe Website',
      'Customer Registration',
      'Basic Analytics',
    ],
    limits: {
      maxProducts: 120,
      maxStaff: 3,
      spinAndWin: false,
      googleSheets: false,
      whatsapp: false,
      customDomain: false,
      advancedBranding: false,
      advancedAnalytics: false,
      prioritySupport: false,
    },
    isPopular: false,
    sortOrder: 1,
  },
  {
    slug: 'professional',
    name: 'Professional',
    tagline: 'Grow repeat footfall with Spin & Win, WhatsApp & Sheets.',
    pricing: { monthly: 999, quarterly: 2799, half_yearly: 5399, yearly: 9999 },
    gstRate: 18,
    trialDays: 14,
    features: [
      'Everything in Starter',
      'Spin & Win Loyalty Wheel',
      'Google Sheets Live Sync',
      'WhatsApp Business Integration',
      'Customer & Coupon Management',
      'Advanced Analytics & CSV Export',
    ],
    limits: {
      maxProducts: 500,
      maxStaff: 10,
      spinAndWin: true,
      googleSheets: true,
      whatsapp: true,
      customDomain: false,
      advancedBranding: true,
      advancedAnalytics: true,
      prioritySupport: false,
    },
    isPopular: true,
    sortOrder: 2,
  },
  {
    slug: 'premium',
    name: 'Premium',
    tagline: 'Full white-label hospitality suite with custom domain.',
    pricing: { monthly: 1999, quarterly: 5599, half_yearly: 10799, yearly: 19999 },
    gstRate: 18,
    trialDays: 14,
    features: [
      'Everything in Professional',
      'Custom Domain Support',
      'Advanced Branding & Themes',
      'Priority WhatsApp & Support',
      'Extended Staff Access',
      'Full Revenue & Retention Suite',
    ],
    limits: {
      maxProducts: 2000,
      maxStaff: 50,
      spinAndWin: true,
      googleSheets: true,
      whatsapp: true,
      customDomain: true,
      advancedBranding: true,
      advancedAnalytics: true,
      prioritySupport: true,
    },
    isPopular: false,
    sortOrder: 3,
  },
];

export async function nextCafeId() {
  const updated = await Counter.findByIdAndUpdate(
    'cafeId',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `CAF-${updated.seq + 1000}`;
}

export async function ensureSaaSSeed() {
  // 1. Seed Roles
  for (const role of DEFAULT_ROLES) {
    await Role.updateOne({ key: role.key }, { $setOnInsert: role }, { upsert: true });
  }

  // 2. Seed Subscription Plans
  for (const plan of DEFAULT_PLANS) {
    await SubscriptionPlan.updateOne({ slug: plan.slug }, { $setOnInsert: plan }, { upsert: true });
  }

  // 3. Ensure default Tenant #1 ('nexora-cafe') exists for all legacy data
  let defaultTenant = await Tenant.findOne({ slug: 'nexora-cafe' });
  if (!defaultTenant) {
    const oneYear = new Date();
    oneYear.setUTCFullYear(oneYear.getUTCFullYear() + 1);
    const cafeId = await nextCafeId();
    defaultTenant = await Tenant.create({
      cafeId,
      name: 'NEXORA CAFE',
      slug: 'nexora-cafe',
      ownerName: env.ADMIN_NAME,
      ownerEmail: env.ADMIN_EMAIL,
      ownerMobile: '9876543210',
      city: 'Mumbai',
      state: 'Maharashtra',
      status: 'ACTIVE',
      currentPlanSlug: 'premium',
      subscriptionEndsAt: oneYear,
      isComplimentary: true,
    });
    console.log(`[SaaS Seed] Created default tenant: ${defaultTenant.name} (${defaultTenant.cafeId})`);
  }

  // 4. Attach legacy customers with null tenantId to default Tenant #1
  await Customer.updateMany(
    { tenantId: null },
    { $set: { tenantId: defaultTenant._id } }
  );

  // 5. Ensure CafeSettings, default Campaign, and 30-category starter catalog exist for Tenant #1
  await CafeSettings.updateOne(
    { tenantId: defaultTenant._id },
    {
      $setOnInsert: {
        tenantId: defaultTenant._id,
        cafeName: 'NEXORA CAFE',
        tagline: 'Your Coffee, Your Luck, Your Reward!',
        description: 'Specialty roasts, artisanal desserts, and exclusive QR rewards.',
        aboutUs: 'NEXORA CAFE crafts specialty single-origin espresso pours paired with modern hospitality and instant loyalty rewards.',
        coverImageUrl: '/images/hero-cafe.jpg',
        email: env.ADMIN_EMAIL,
        openingHours: '9:00 AM – 11:00 PM (Daily)',
      },
    },
    { upsert: true }
  );

  await Campaign.updateOne(
    { tenantId: defaultTenant._id, slug: 'default-spin' },
    {
      $setOnInsert: {
        tenantId: defaultTenant._id,
        name: 'Spin & Win Your Coffee Reward',
        slug: 'default-spin',
        description: 'Register once and spin for an instant discount of up to 10% OFF.',
        isEnabled: true,
        maxDiscount: 10,
        couponExpiryDays: env.DEFAULT_COUPON_EXPIRY_DAYS,
        minPurchaseAmount: env.DEFAULT_MIN_PURCHASE_AMOUNT,
        probabilities: DEFAULT_PROBABILITIES,
      },
    },
    { upsert: true }
  );

  const existingSub = await Subscription.findOne({ tenantId: defaultTenant._id });
  if (!existingSub) {
    const endsAt = new Date();
    endsAt.setUTCFullYear(endsAt.getUTCFullYear() + 1);
    await Subscription.create({
      tenantId: defaultTenant._id,
      planSlug: 'premium',
      billingCycle: 'complimentary',
      status: 'ACTIVE',
      amount: 0,
      endsAt,
      notes: 'Flagship NEXORA CAFE tenant',
    });
  }

  await seedStarterCatalogForTenant(defaultTenant._id);

  // 6. Seed Platform Super Admin User
  const superEmail = env.SUPER_ADMIN_EMAIL;
  const existingSuper = await User.findOne({ email: superEmail });
  if (!existingSuper && env.SUPER_ADMIN_PASSWORD) {
    const passwordHash = await User.hashPassword(env.SUPER_ADMIN_PASSWORD);
    await User.create({
      tenantId: null,
      name: env.SUPER_ADMIN_NAME,
      email: superEmail,
      passwordHash,
      role: 'super_admin',
      permissions: ['*'],
      isActive: true,
      emailVerified: true,
      accountStatus: 'ACTIVE',
    });
    console.log(`[SaaS Seed] Seeded Super Admin: ${superEmail}`);
  } else if (existingSuper && existingSuper.role !== 'super_admin') {
    // Keep existing user role intact; fallback dedicated superadmin email
    const altEmail = 'superadmin@nexora.com';
    const altExists = await User.findOne({ email: altEmail });
    if (!altExists && env.SUPER_ADMIN_PASSWORD) {
      const passwordHash = await User.hashPassword(env.SUPER_ADMIN_PASSWORD);
      await User.create({
        tenantId: null,
        name: 'NEXORA Platform Owner',
        email: altEmail,
        passwordHash,
        role: 'super_admin',
        permissions: ['*'],
        isActive: true,
        emailVerified: true,
        accountStatus: 'ACTIVE',
      });
      console.log(`[SaaS Seed] Seeded Super Admin: ${altEmail}`);
    }
  }

  // 7. Also mirror default Admin as Owner for Tenant #1 under a clean email if different
  const legacyAdmin = await Admin.findOne({ role: 'admin' }).select('+passwordHash');
  if (legacyAdmin) {
    const ownerEmail = legacyAdmin.email === superEmail ? 'owner@nexoracafe.com' : legacyAdmin.email;
    const ownerExists = await User.findOne({ email: ownerEmail });
    if (!ownerExists) {
      await User.create({
        tenantId: defaultTenant._id,
        name: legacyAdmin.name,
        email: ownerEmail,
        passwordHash: legacyAdmin.passwordHash,
        role: 'owner',
        permissions: ['*'],
        isActive: true,
        emailVerified: true,
        accountStatus: 'ACTIVE',
      });
      console.log(`[SaaS Seed] Seeded flagship Owner: ${ownerEmail}`);
    }
  }

  // 8. Mirror legacy Staff user into SaaS Users collection
  const legacyStaff = await Admin.findOne({ role: 'staff' }).select('+passwordHash');
  if (legacyStaff) {
    const staffExists = await User.findOne({ email: legacyStaff.email });
    if (!staffExists) {
      await User.create({
        tenantId: defaultTenant._id,
        name: legacyStaff.name,
        email: legacyStaff.email,
        passwordHash: legacyStaff.passwordHash,
        role: 'staff',
        permissions: ['coupons.verify', 'coupons.redeem', 'menu.read'],
        isActive: true,
        emailVerified: true,
        accountStatus: 'ACTIVE',
      });
      console.log(`[SaaS Seed] Seeded flagship Staff: ${legacyStaff.email}`);
    }
  }
}
