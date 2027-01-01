import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_ADMIN_SECRET = 'test_admin_jwt_secret_value_min_32_characters_long';
process.env.JWT_CUSTOMER_SECRET = 'test_customer_jwt_secret_value_min_32_characters_long';
process.env.ADMIN_EMAIL = 'admin@nexoratest.com';
process.env.ADMIN_PASSWORD = 'TestAdminPassword@2026!';
process.env.STAFF_EMAIL = 'staff@nexoratest.com';
process.env.STAFF_PASSWORD = 'TestStaffPassword@2026!';
process.env.GOOGLE_SHEETS_ENABLED = 'false';
process.env.WHATSAPP_ENABLED = 'false';

const { createApp } = await import('../src/app.js');
const { ensureSeedData } = await import('../src/services/seed.js');
const { selectWeightedReward } = await import('../src/services/rewardEngine.js');
const { Customer } = await import('../src/models/Customer.js');
const { buildCustomerSheetRow, SHEET_HEADERS } = await import('../src/services/googleSheets.js');

let mongod;
let server;
let baseUrl;

async function apiCall(path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text, headers: res.headers };
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('nexora_test'));
  await ensureSeedData();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('NEXORA CAFE — Security & Loyalty Integration Tests', () => {
  let customerToken;
  let customerCoupon;
  let customerDiscount;
  let adminToken;
  let staffToken;

  it('reward engine NEVER exceeds 10% across 10,000 spins', () => {
    const allowed = new Set([0, 2, 3, 5, 7, 10]);
    for (let i = 0; i < 10000; i += 1) {
      const r = selectWeightedReward();
      assert.ok(allowed.has(r.discount), `Unexpected discount ${r.discount}`);
      assert.ok(r.discount <= 10, `Exceeded 10% cap: ${r.discount}`);
    }
  });

  it('GET /api/campaign returns public segments without leaking probabilities', async () => {
    const res = await apiCall('/api/campaign');
    assert.equal(res.status, 200);
    assert.equal(res.json.campaign.maxDiscount, 10);
    assert.equal(res.json.campaign.segments.length, 6);
    assert.equal(res.json.campaign.segments[0].probability, undefined);
  });

  it('POST /api/customers/register rejects invalid Indian mobiles and future DOBs', async () => {
    const badMobile = await apiCall('/api/customers/register', {
      method: 'POST',
      body: { fullName: 'Test User', mobileNumber: '1234567890', dateOfBirth: '1998-05-15', whatsappConsent: true },
    });
    assert.equal(badMobile.status, 400);
    assert.ok(badMobile.json.errors.mobileNumber);

    const futureDob = await apiCall('/api/customers/register', {
      method: 'POST',
      body: { fullName: 'Test User', mobileNumber: '9876543210', dateOfBirth: '2099-01-01', whatsappConsent: false },
    });
    assert.equal(futureDob.status, 400);
    assert.ok(futureDob.json.errors.dateOfBirth);
  });

  it('POST /api/customers/register creates customer and blocks duplicate mobile', async () => {
    const created = await apiCall('/api/customers/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Mehta',
        mobileNumber: '9876543210',
        dateOfBirth: '1996-08-21',
        whatsappConsent: true,
      },
    });
    assert.equal(created.status, 201);
    assert.ok(created.json.token);
    assert.match(created.json.customer.customerId, /^NX-\d+$/);
    customerToken = created.json.token;

    const dup = await apiCall('/api/customers/register', {
      method: 'POST',
      body: {
        fullName: 'Duplicate Attempt',
        mobileNumber: '9876543210',
        dateOfBirth: '1996-08-21',
        whatsappConsent: true,
      },
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.json.code, 'DUPLICATE_MOBILE');
  });

  it('POST /api/customers/recover requires matching DOB + mobile', async () => {
    const wrongDob = await apiCall('/api/customers/recover', {
      method: 'POST',
      body: { mobileNumber: '9876543210', dateOfBirth: '1995-01-01' },
    });
    assert.equal(wrongDob.status, 404);

    const rightDob = await apiCall('/api/customers/recover', {
      method: 'POST',
      body: { mobileNumber: '9876543210', dateOfBirth: '1996-08-21' },
    });
    assert.equal(rightDob.status, 200);
    assert.ok(rightDob.json.token);
  });

  it('POST /api/customers/spin prevents unauthenticated, concurrent, and repeated spins', async () => {
    const unauth = await apiCall('/api/customers/spin', { method: 'POST' });
    assert.equal(unauth.status, 401);

    // Fire 5 simultaneous spins for the same customer
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        apiCall('/api/customers/spin', {
          method: 'POST',
          headers: { 'x-customer-token': customerToken },
        })
      )
    );

    const wins = results.filter((r) => r.status === 200);
    const blocked = results.filter((r) => r.status === 409);
    assert.equal(wins.length, 1, 'Exactly ONE concurrent spin must succeed');
    assert.equal(blocked.length, 4, 'All 4 competing spins must be blocked');

    const win = wins[0].json;
    customerCoupon = win.customer.couponCode;
    customerDiscount = win.customer.winningDiscount;
    assert.ok(customerDiscount >= 0 && customerDiscount <= 10);
    assert.match(customerCoupon, /^NEXORA-[A-Z0-9]{5,6}$/);

    // WhatsApp must honestly stay NOT_CONFIGURED (never falsely SENT/DELIVERED)
    if (customerDiscount > 0) {
      assert.equal(win.customer.whatsappStatus, 'NOT_CONFIGURED');
    }

    // Retry spin sequentially after completion -> still 409
    const repeat = await apiCall('/api/customers/spin', {
      method: 'POST',
      headers: { 'x-customer-token': customerToken },
    });
    assert.equal(repeat.status, 409);
    assert.equal(repeat.json.customer.couponCode, customerCoupon);
  });

  it('Google Sheets row builder matches exact 12-column contract', async () => {
    const doc = await Customer.findOne({ mobileNumber: '9876543210' });
    const row = buildCustomerSheetRow(doc);
    assert.equal(SHEET_HEADERS.length, 12);
    assert.equal(row.length, 12);
    assert.equal(row[0], doc.customerId);
    assert.equal(row[3], 'Aarav Mehta');
    assert.equal(row[4], '9876543210');
    assert.equal(row[7], customerCoupon);
    assert.equal(row[10], 'YES');
  });

  it('Admin login, settings ceiling (>10% blocked), stats, and CSV export work securely', async () => {
    const unauthStats = await apiCall('/api/admin/stats');
    assert.equal(unauthStats.status, 401);

    const badLogin = await apiCall('/api/admin/login', {
      method: 'POST',
      body: { email: 'admin@nexoratest.com', password: 'WrongPassword!' },
    });
    assert.equal(badLogin.status, 401);

    const login = await apiCall('/api/admin/login', {
      method: 'POST',
      body: { email: 'admin@nexoratest.com', password: 'TestAdminPassword@2026!' },
    });
    assert.equal(login.status, 200);
    adminToken = login.json.token;

    const stats = await apiCall('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(stats.status, 200);
    assert.equal(stats.json.stats.totalCustomers, 1);
    assert.equal(stats.json.stats.totalSpins, 1);

    // Block >10% probability hack
    const hackProb = await apiCall('/api/admin/settings', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        probabilities: [
          { discount: 0, probability: 10 },
          { discount: 2, probability: 20 },
          { discount: 3, probability: 20 },
          { discount: 5, probability: 20 },
          { discount: 7, probability: 15 },
          { discount: 15, probability: 15 },
        ],
      },
    });
    assert.equal(hackProb.status, 400);

    // Block probabilities not summing to 100
    const badSum = await apiCall('/api/admin/settings', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        probabilities: [
          { discount: 0, probability: 10 },
          { discount: 2, probability: 10 },
          { discount: 3, probability: 10 },
          { discount: 5, probability: 10 },
          { discount: 7, probability: 10 },
          { discount: 10, probability: 10 },
        ],
      },
    });
    assert.equal(badSum.status, 400);

    const csv = await apiCall('/api/admin/customers/export', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(csv.status, 200);
    assert.ok(csv.text.includes('Customer ID'));
    assert.ok(csv.text.includes('Aarav Mehta'));
  });

  it('Staff RBAC and atomic single-use coupon redemption work cleanly', async () => {
    const staffLogin = await apiCall('/api/admin/login', {
      method: 'POST',
      body: { email: 'staff@nexoratest.com', password: 'TestStaffPassword@2026!' },
    });
    assert.equal(staffLogin.status, 200);
    staffToken = staffLogin.json.token;

    // Staff must NOT access admin dashboard endpoints
    const forbidden = await apiCall('/api/admin/stats', {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(forbidden.status, 403);

    // Force a guaranteed 7% coupon record for deterministic redemption test
    const doc = await Customer.findOne({ mobileNumber: '9876543210' });
    doc.winningDiscount = 7;
    doc.couponStatus = 'ACTIVE';
    doc.couponExpiry = new Date(Date.now() + 86400000 * 7);
    await doc.save();

    // Unauthenticated verify blocked
    const unauthVerify = await apiCall(`/api/coupons/verify/${customerCoupon}`);
    assert.equal(unauthVerify.status, 401);

    // Staff verifies valid coupon
    const verified = await apiCall(`/api/coupons/verify/${customerCoupon}`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert.equal(verified.status, 200);
    assert.equal(verified.json.coupon.canRedeem, true);
    assert.equal(verified.json.coupon.winningDiscount, 7);

    // Concurrent double redemption race -> strictly 1 succeeds, 1 fails with 409
    const redeemAttempts = await Promise.all([
      apiCall('/api/coupons/redeem', {
        method: 'POST',
        headers: { Authorization: `Bearer ${staffToken}` },
        body: { code: customerCoupon },
      }),
      apiCall('/api/coupons/redeem', {
        method: 'POST',
        headers: { Authorization: `Bearer ${staffToken}` },
        body: { code: customerCoupon },
      }),
    ]);
    assert.equal(redeemAttempts.filter((r) => r.status === 200).length, 1);
    assert.equal(redeemAttempts.filter((r) => r.status === 409).length, 1);

    // Verify 0% coupon cannot be redeemed for a discount
    const zeroDoc = await Customer.create({
      customerId: 'NX-9999',
      fullName: 'Zero Spin Guest',
      mobileNumber: '9123456789',
      dateOfBirth: new Date('1999-02-02'),
      whatsappConsent: false,
      hasSpun: true,
      winningDiscount: 0,
      couponCode: 'NEXORA-Z3R00',
      couponStatus: 'NO_DISCOUNT',
      couponExpiry: new Date(Date.now() + 86400000 * 7),
    });
    const zeroRedeem = await apiCall('/api/coupons/redeem', {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: { code: zeroDoc.couponCode },
    });
    assert.equal(zeroRedeem.status, 400);
  });
});
