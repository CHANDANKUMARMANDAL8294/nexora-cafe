import crypto from 'node:crypto';
import { Admin } from '../models/Admin.js';
import { Settings } from '../models/Settings.js';
import { env } from '../config/env.js';
import { ensureSaaSSeed } from './saasSeed.js';

export async function ensureSeedData() {
  // 1. Ensure singleton campaign settings exist
  const existingSettings = await Settings.findById('campaign');
  if (!existingSettings) {
    await Settings.create({
      _id: 'campaign',
      couponExpiryDays: env.DEFAULT_COUPON_EXPIRY_DAYS,
      minPurchaseAmount: env.DEFAULT_MIN_PURCHASE_AMOUNT,
    });
    console.log('[Seed] Initialized default campaign settings.');
  }

  // 2. Ensure initial admin account exists
  const adminCount = await Admin.countDocuments({ role: 'admin' });
  if (adminCount === 0) {
    let initialPassword = env.ADMIN_PASSWORD;
    if (!initialPassword) {
      if (env.IS_PROD) {
        console.warn('[Seed] ADMIN_PASSWORD not set! Skipping admin creation in production.');
      } else {
        initialPassword = crypto.randomBytes(9).toString('base64url');
        console.warn('====================================================================');
        console.warn(`[Seed] Created initial DEV Admin: ${env.ADMIN_EMAIL}`);
        console.warn(`[Seed] Generated temporary password: ${initialPassword}`);
        console.warn('[Seed] Set ADMIN_EMAIL & ADMIN_PASSWORD in server/.env for persistent login.');
        console.warn('====================================================================');
      }
    }

    if (initialPassword) {
      const passwordHash = await Admin.hashPassword(initialPassword);
      await Admin.create({
        name: env.ADMIN_NAME,
        email: env.ADMIN_EMAIL,
        passwordHash,
        role: 'admin',
        isActive: true,
      });
      console.log(`[Seed] Seeded admin account: ${env.ADMIN_EMAIL}`);
    }
  }

  // 3. Optional staff account when STAFF_PASSWORD is supplied
  if (env.STAFF_EMAIL && env.STAFF_PASSWORD) {
    const existingStaff = await Admin.findOne({ email: env.STAFF_EMAIL });
    if (!existingStaff) {
      const passwordHash = await Admin.hashPassword(env.STAFF_PASSWORD);
      await Admin.create({
        name: env.STAFF_NAME,
        email: env.STAFF_EMAIL,
        passwordHash,
        role: 'staff',
        isActive: true,
      });
      console.log(`[Seed] Seeded staff account: ${env.STAFF_EMAIL}`);
    }
  }

  // 4. Multi-tenant SaaS collections, plans, roles, default tenant migration & starter catalog
  await ensureSaaSSeed();
}
