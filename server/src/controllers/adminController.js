import { Admin } from '../models/Admin.js';
import { Customer } from '../models/Customer.js';
import { getCampaignSettings, ALLOWED_DISCOUNTS } from '../models/Settings.js';
import { signAdminToken, setAdminCookie, clearAdminCookie } from '../middleware/auth.js';
import { validateProbabilities, cleanString } from '../utils/validators.js';
import {
  csvEscape,
  formatISTDate,
  formatISTTime,
  formatISODateOnly,
  formatDisplayDate,
} from '../utils/formatters.js';
import {
  syncCustomerToSheets,
  retryPendingSheetsSync,
  getSheetsHealthStatus,
} from '../services/googleSheets.js';
import { sendSpinRewardWhatsApp, getWhatsAppHealthStatus } from '../services/whatsapp.js';
import { env } from '../config/env.js';

export async function adminLogin(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const admin = await Admin.findOne({ email }).select('+passwordHash');
    if (!admin || !admin.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const valid = await admin.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = signAdminToken(admin);
    setAdminCookie(res, token);

    return res.json({
      success: true,
      token,
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export function adminLogout(_req, res) {
  clearAdminCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
}

export function getAdminMe(req, res) {
  res.json({
    success: true,
    user: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
      lastLoginAt: req.admin.lastLoginAt,
    },
  });
}

export async function getDashboardStats(_req, res, next) {
  try {
    const now = new Date();
    // Auto-mark expired ACTIVE coupons accurately in stats aggregation
    await Customer.updateMany(
      { couponStatus: 'ACTIVE', couponExpiry: { $lt: now } },
      { $set: { couponStatus: 'EXPIRED' } }
    );

    const [
      totalCustomers,
      totalSpins,
      totalCouponsGenerated,
      redeemedCoupons,
      unredeemedCoupons,
      expiredCoupons,
      noDiscountSpins,
      discountAgg,
      sheetsAgg,
      whatsappAgg,
      recentRegistrations,
      settings,
    ] = await Promise.all([
      Customer.countDocuments(),
      Customer.countDocuments({ hasSpun: true }),
      Customer.countDocuments({ couponCode: { $ne: null } }),
      Customer.countDocuments({ couponStatus: 'REDEEMED' }),
      Customer.countDocuments({ couponStatus: 'ACTIVE' }),
      Customer.countDocuments({ couponStatus: 'EXPIRED' }),
      Customer.countDocuments({ winningDiscount: 0 }),
      Customer.aggregate([
        { $match: { hasSpun: true, winningDiscount: { $ne: null } } },
        { $group: { _id: '$winningDiscount', count: { $sum: 1 } } },
      ]),
      Customer.aggregate([
        { $group: { _id: '$sheetsSyncStatus', count: { $sum: 1 } } },
      ]),
      Customer.aggregate([
        { $group: { _id: '$whatsappStatus', count: { $sum: 1 } } },
      ]),
      Customer.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .select('customerId fullName mobileNumber winningDiscount couponCode couponStatus whatsappStatus sheetsSyncStatus createdAt'),
      getCampaignSettings(),
    ]);

    const discountDistribution = ALLOWED_DISCOUNTS.map((d) => {
      const found = discountAgg.find((a) => a._id === d);
      return {
        discount: d,
        label: `${d}%`,
        count: found ? found.count : 0,
      };
    });

    const mapCounts = (arr) =>
      arr.reduce((acc, item) => {
        acc[item._id || 'UNKNOWN'] = item.count;
        return acc;
      }, {});

    return res.json({
      success: true,
      stats: {
        totalCustomers,
        totalSpins,
        totalCouponsGenerated,
        redeemedCoupons,
        unredeemedCoupons,
        expiredCoupons,
        noDiscountSpins,
        discountDistribution,
        sheetsSummary: mapCounts(sheetsAgg),
        whatsappSummary: mapCounts(whatsappAgg),
        recentRegistrations,
      },
      integrations: {
        googleSheets: getSheetsHealthStatus(),
        whatsapp: getWhatsAppHealthStatus(),
      },
      campaign: {
        enabled: settings.campaignEnabled,
        publicRegisterUrl: `${env.PUBLIC_APP_URL}/register`,
        couponExpiryDays: settings.couponExpiryDays,
        minPurchaseAmount: settings.minPurchaseAmount,
      },
    });
  } catch (err) {
    next(err);
  }
}

function buildCustomerQuery(query = {}) {
  const filter = {};
  const search = cleanString(query.search || '');
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { fullName: regex },
      { mobileNumber: regex },
      { couponCode: regex },
      { customerId: regex },
    ];
  }

  if (query.discount !== undefined && query.discount !== '' && query.discount !== 'ALL') {
    const d = Number(query.discount);
    if (Number.isFinite(d) && ALLOWED_DISCOUNTS.includes(d)) {
      filter.winningDiscount = d;
    }
  }

  if (query.couponStatus && query.couponStatus !== 'ALL') {
    const allowed = ['PENDING_SPIN', 'ACTIVE', 'REDEEMED', 'EXPIRED', 'NO_DISCOUNT', 'CANCELLED'];
    if (allowed.includes(query.couponStatus)) {
      filter.couponStatus = query.couponStatus;
    }
  }

  if (query.sheetsStatus && query.sheetsStatus !== 'ALL') {
    const allowed = ['PENDING', 'SYNCED', 'FAILED', 'NOT_CONFIGURED'];
    if (allowed.includes(query.sheetsStatus)) {
      filter.sheetsSyncStatus = query.sheetsStatus;
    }
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate && /^\d{4}-\d{2}-\d{2}$/.test(query.startDate)) {
      filter.createdAt.$gte = new Date(`${query.startDate}T00:00:00.000+05:30`);
    }
    if (query.endDate && /^\d{4}-\d{2}-\d{2}$/.test(query.endDate)) {
      filter.createdAt.$lte = new Date(`${query.endDate}T23:59:59.999+05:30`);
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  return filter;
}

export async function listCustomers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 20));
    const filter = buildCustomerQuery(req.query);

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Customer.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerDetail(req, res, next) {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer record not found.' });
    }
    return res.json({ success: true, customer });
  } catch (err) {
    next(err);
  }
}

export async function updateCustomerCouponStatus(req, res, next) {
  try {
    const { status } = req.body || {};
    const allowed = ['ACTIVE', 'REDEEMED', 'EXPIRED', 'CANCELLED'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid coupon status.' });
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    if (!customer.hasSpun || customer.winningDiscount === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot change coupon status for unspun or 0% discount entries.',
      });
    }

    customer.couponStatus = status;
    if (status === 'REDEEMED') {
      customer.redeemedAt = new Date();
      customer.redeemedBy = req.admin.email;
    } else if (status === 'ACTIVE') {
      customer.redeemedAt = null;
      customer.redeemedBy = null;
    }
    await customer.save();

    syncCustomerToSheets(customer).catch(() => {});

    return res.json({
      success: true,
      message: `Coupon status updated to ${status}.`,
      customer,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportCustomersCsv(req, res, next) {
  try {
    const filter = buildCustomerQuery(req.query);
    const customers = await Customer.find(filter).sort({ createdAt: -1 }).limit(10000);

    const headers = [
      'Customer ID',
      'Registration Date',
      'Registration Time',
      'Customer Name',
      'Mobile Number',
      'Date of Birth',
      'Winning Discount',
      'Coupon Code',
      'Coupon Status',
      'Coupon Expiry',
      'WhatsApp Consent',
      'WhatsApp Message Status',
      'Google Sheets Sync',
    ];

    const lines = [headers.map(csvEscape).join(',')];
    for (const c of customers) {
      lines.push(
        [
          c.customerId,
          formatISTDate(c.createdAt),
          formatISTTime(c.createdAt),
          c.fullName,
          c.mobileNumber,
          formatISODateOnly(c.dateOfBirth),
          c.hasSpun && c.winningDiscount !== null ? `${c.winningDiscount}%` : 'Pending',
          c.couponCode || '',
          c.couponStatus,
          c.couponExpiry ? formatDisplayDate(c.couponExpiry) : '',
          c.whatsappConsent ? 'YES' : 'NO',
          c.whatsappStatus,
          c.sheetsSyncStatus,
        ]
          .map(csvEscape)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="nexora-customers-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(lines.join('\r\n'));
  } catch (err) {
    next(err);
  }
}

export async function getAdminSettings(_req, res, next) {
  try {
    const settings = await getCampaignSettings();
    res.json({
      success: true,
      settings,
      integrations: {
        googleSheets: getSheetsHealthStatus(),
        whatsapp: getWhatsAppHealthStatus(),
      },
      publicRegisterUrl: `${env.PUBLIC_APP_URL}/register`,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminSettings(req, res, next) {
  try {
    const settings = await getCampaignSettings();
    const {
      campaignEnabled,
      campaignTitle,
      probabilities,
      couponExpiryDays,
      minPurchaseAmount,
      redemptionRules,
    } = req.body || {};

    if (typeof campaignEnabled === 'boolean') {
      settings.campaignEnabled = campaignEnabled;
    }
    if (typeof campaignTitle === 'string' && cleanString(campaignTitle).length >= 3) {
      settings.campaignTitle = cleanString(campaignTitle).slice(0, 100);
    }
    if (probabilities !== undefined) {
      const check = validateProbabilities(probabilities);
      if (!check.valid) {
        return res.status(400).json({ success: false, message: check.error });
      }
      settings.probabilities = check.probabilities;
    }
    if (couponExpiryDays !== undefined) {
      const days = Number(couponExpiryDays);
      if (!Number.isFinite(days) || days < 1 || days > 365) {
        return res.status(400).json({ success: false, message: 'Coupon expiry must be between 1 and 365 days.' });
      }
      settings.couponExpiryDays = Math.round(days);
    }
    if (minPurchaseAmount !== undefined) {
      const amount = Number(minPurchaseAmount);
      if (!Number.isFinite(amount) || amount < 0 || amount > 50000) {
        return res.status(400).json({ success: false, message: 'Minimum purchase must be between ₹0 and ₹50,000.' });
      }
      settings.minPurchaseAmount = Math.round(amount);
    }
    if (typeof redemptionRules === 'string') {
      settings.redemptionRules = cleanString(redemptionRules).slice(0, 1000);
    }

    settings.updatedBy = req.admin.email;
    await settings.save();

    return res.json({
      success: true,
      message: 'Campaign settings saved successfully.',
      settings,
    });
  } catch (err) {
    next(err);
  }
}

export async function triggerSheetsSync(_req, res, next) {
  try {
    const result = await retryPendingSheetsSync(50);
    if (!result.configured) {
      return res.json({
        success: false,
        message: 'Google Sheets API credentials are not configured yet. Add them in server/.env.',
        result,
      });
    }
    return res.json({
      success: true,
      message: `Sync complete: ${result.synced} synced, ${result.failed} failed (${result.attempted} attempted).`,
      result,
    });
  } catch (err) {
    next(err);
  }
}

export async function retrySingleSheetsSync(req, res, next) {
  try {
    const result = await syncCustomerToSheets(req.params.id);
    const customer = await Customer.findById(req.params.id);
    return res.json({
      success: result.ok,
      message: result.ok
        ? 'Customer synced to Google Sheets.'
        : result.error || `Sync status: ${result.status}`,
      customer,
    });
  } catch (err) {
    next(err);
  }
}

export async function retrySingleWhatsApp(req, res, next) {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    const result = await sendSpinRewardWhatsApp(customer);
    const updated = await Customer.findById(customer._id);
    syncCustomerToSheets(updated).catch(() => {});

    return res.json({
      success: result.ok,
      message: result.ok
        ? 'WhatsApp reward message sent via Cloud API!'
        : result.error || result.reason || `Status: ${result.status}`,
      customer: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function listTeamUsers(_req, res, next) {
  try {
    const users = await Admin.find().sort({ createdAt: -1 }).select('name email role isActive lastLoginAt createdAt');
    res.json({ success: true, users });
  } catch (err) {
    next(err);
  }
}

export async function createTeamUser(req, res, next) {
  try {
    const name = cleanString(req.body?.name);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'admin' ? 'admin' : 'staff';

    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter a valid name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const exists = await Admin.findOne({ email });
    if (exists) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await Admin.hashPassword(password);
    const user = await Admin.create({ name, email, passwordHash, role, isActive: true });

    res.status(201).json({
      success: true,
      message: `${role === 'admin' ? 'Admin' : 'Staff'} account created.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
}
