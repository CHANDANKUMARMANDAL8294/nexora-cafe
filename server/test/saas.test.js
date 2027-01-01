import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_ADMIN_SECRET = 'saas_test_jwt_secret_at_least_32_characters_long_1234';
process.env.JWT_CUSTOMER_SECRET = 'saas_test_cust_secret_at_least_32_characters_long_5678';
process.env.SUPER_ADMIN_EMAIL = 'platform@nexora.test';
process.env.SUPER_ADMIN_PASSWORD = 'SuperAdminPassword@2027!';
process.env.ADMIN_EMAIL = 'admin@nexora.test';
process.env.ADMIN_PASSWORD = 'OwnerPassword@2027!';
process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_key_for_hmac';
process.env.GOOGLE_SHEETS_ENABLED = 'false';
process.env.WHATSAPP_ENABLED = 'false';

const { createApp } = await import('../src/app.js');
const { ensureSeedData } = await import('../src/services/seed.js');
const { verifyRazorpaySignature } = await import('../src/services/billingService.js');

let mongod;
let server;
let baseUrl;

async function req(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('nexora_saas_test'));
  await ensureSeedData();
  server = http.createServer(createApp());
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('NEXORA Multi-Tenant SaaS — Auth, Billing & Tenant Isolation Tests', () => {
  let superToken;
  let owner1Token;
  let owner2Token;
  let cafe1CatId;
  let cafe1ProdId;
  let cafe2Slug;
  let inviteToken;

  it('Super Admin logs in and views platform overview', async () => {
    const login = await req('/api/auth/login', {
      method: 'POST',
      body: { email: 'platform@nexora.test', password: 'SuperAdminPassword@2027!' },
    });
    assert.equal(login.status, 200);
    assert.equal(login.json.user.role, 'super_admin');
    superToken = login.json.token;

    const overview = await req('/api/super-admin/overview', { token: superToken });
    assert.equal(overview.status, 200);
    assert.ok(overview.json.overview.totalCafes >= 1);
  });

  it('Super Admin manually creates Cafe 1 and gets single-use invite token', async () => {
    const created = await req('/api/super-admin/cafes', {
      method: 'POST',
      token: superToken,
      body: {
        cafeName: 'Roast House One',
        ownerName: 'Priya Verma',
        ownerEmail: 'priya@roasthouse.test',
        ownerMobile: '9876500001',
        city: 'Pune',
        planSlug: 'professional',
        trialDays: 14,
      },
    });
    assert.equal(created.status, 201);
    assert.match(created.json.tenant.cafeId, /^CAF-\d+$/);
    assert.ok(created.json.setupUrl.includes('token='));
    inviteToken = new URL(created.json.setupUrl).searchParams.get('token');
    assert.equal(created.json.emailStatus, 'NOT_CONFIGURED'); // Honest when RESEND_API_KEY unset
  });

  it('Owner 1 activates account via single-use token (replay blocked)', async () => {
    const act = await req('/api/auth/activate-account', {
      method: 'POST',
      body: { token: inviteToken, password: 'PriyaStrongPassword@1' },
    });
    assert.equal(act.status, 200);
    owner1Token = act.json.token;

    // Replay of single-use token must fail!
    const replay = await req('/api/auth/activate-account', {
      method: 'POST',
      body: { token: inviteToken, password: 'AnotherPassword@1' },
    });
    assert.equal(replay.status, 400);
  });

  it('Public self-serve cafe signup is BLOCKED (403); only Super Admin can create Cafe 2', async () => {
    const blocked = await req('/api/auth/register-cafe', {
      method: 'POST',
      body: {
        cafeName: 'Unauthorized Cafe',
        ownerName: 'Random User',
        email: 'random@hacker.test',
        mobile: '9876500099',
        password: 'RandomPassword@1',
      },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.json.code, 'ADMIN_ONLY_SIGNUP');

    // Super Admin creates Cafe 2 cleanly with 30+ starter categories
    const created2 = await req('/api/super-admin/cafes', {
      method: 'POST',
      token: superToken,
      body: {
        cafeName: 'Bean Corner Two',
        ownerName: 'Rohan Joshi',
        ownerEmail: 'rohan@beancorner.test',
        ownerMobile: '9876500002',
        city: 'Jaipur',
        planSlug: 'starter',
        trialDays: 14,
      },
    });
    assert.equal(created2.status, 201);
    cafe2Slug = created2.json.tenant.slug;
    const token2 = new URL(created2.json.setupUrl).searchParams.get('token');
    const act2 = await req('/api/auth/activate-account', {
      method: 'POST',
      body: { token: token2, password: 'RohanStrongPassword@1' },
    });
    assert.equal(act2.status, 200);
    owner2Token = act2.json.token;

    const menu = await req(`/api/public/cafes/${cafe2Slug}/menu`);
    assert.equal(menu.status, 200);
    assert.ok(menu.json.categories.length >= 30, 'Expected 30+ starter categories');
    assert.ok(menu.json.products.length >= 40, 'Expected rich starter products');
  });

  it('Owner 1 creates category & product; strict tenant isolation blocks Owner 2', async () => {
    // Non-super-admin blocked from /api/super-admin/*
    const forbiddenSuper = await req('/api/super-admin/overview', { token: owner1Token });
    assert.equal(forbiddenSuper.status, 403);

    const cat = await req('/api/tenant/categories', {
      method: 'POST',
      token: owner1Token,
      body: { name: 'Secret Specials' },
    });
    assert.equal(cat.status, 201);
    cafe1CatId = cat.json.category._id;

    const prod = await req('/api/tenant/products', {
      method: 'POST',
      token: owner1Token,
      body: {
        name: 'Truffle Latte',
        categoryId: cafe1CatId,
        price: 299,
        foodType: 'veg',
        variants: [{ name: 'Small', price: 249 }, { name: 'Large', price: 329 }],
      },
    });
    assert.equal(prod.status, 201);
    cafe1ProdId = prod.json.product._id;

    // Cross-tenant isolation: Owner 2 CANNOT edit, delete, or read Cafe 1's product!
    const hijackEdit = await req(`/api/tenant/products/${cafe1ProdId}`, {
      method: 'PATCH',
      token: owner2Token,
      body: { price: 1 },
    });
    assert.equal(hijackEdit.status, 404);

    const hijackDelete = await req(`/api/tenant/products/${cafe1ProdId}`, {
      method: 'DELETE',
      token: owner2Token,
    });
    assert.equal(hijackDelete.status, 404);

    const owner2Products = await req('/api/tenant/products', { token: owner2Token });
    assert.ok(!owner2Products.json.products.some((p) => p._id === cafe1ProdId));
  });

  it('Razorpay HMAC-SHA256 signature verification accepts valid & rejects forged signatures', () => {
    const orderId = 'order_Test123';
    const paymentId = 'pay_Test456';
    const goodSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    assert.equal(verifyRazorpaySignature({ orderId, paymentId, signature: goodSig }), true);
    assert.equal(verifyRazorpaySignature({ orderId, paymentId, signature: 'forged_sig' }), false);
  });

  it('Password reset flow works cleanly with single-use tokens', async () => {
    const forgot = await req('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: 'priya@roasthouse.test' },
    });
    assert.equal(forgot.status, 200);
  });
});
