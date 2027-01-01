import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { SubscriptionPlan, Subscription, Payment, Invoice } from '../models/billing.js';
import { Tenant } from '../models/Tenant.js';
import { Counter } from '../models/Customer.js';
import { sendSubscriptionEmail } from './emailService.js';

export const CYCLE_MONTHS = {
  monthly: 1,
  quarterly: 3,
  half_yearly: 6,
  yearly: 12,
};

export function isRazorpayConfigured() {
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

export function addMonths(date, months) {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

export async function nextInvoiceNumber() {
  const year = new Date().getUTCFullYear();
  const c = await Counter.findByIdAndUpdate(
    `invoice_${year}`,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `INV-${year}-${String(c.seq).padStart(4, '0')}`;
}

export async function createRazorpayOrder({ amountInInr, receipt, notes = {} }) {
  if (!isRazorpayConfigured()) {
    throw Object.assign(
      new Error('Razorpay payment gateway is not configured in server environment variables.'),
      { statusCode: 503, code: 'RAZORPAY_NOT_CONFIGURED' }
    );
  }

  const amountPaise = Math.round(amountInInr * 100);
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: String(receipt).slice(0, 40),
      notes,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || `Razorpay returned HTTP ${res.status}`);
  }
  return data;
}

export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!env.RAZORPAY_KEY_SECRET || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(rawBody, signature) {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !rawBody || !signature) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signature), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function activatePaidSubscription({ payment, razorpayPaymentId, razorpaySignature }) {
  if (payment.status === 'PAID') return { alreadyProcessed: true, payment };

  const tenant = await Tenant.findById(payment.tenantId);
  const plan = await SubscriptionPlan.findOne({ slug: payment.planSlug });
  if (!tenant || !plan) throw new Error('Tenant or plan missing during activation.');

  const months = CYCLE_MONTHS[payment.billingCycle] || 1;
  const baseStart =
    tenant.subscriptionEndsAt && tenant.subscriptionEndsAt > new Date()
      ? tenant.subscriptionEndsAt
      : new Date();
  const endsAt = addMonths(baseStart, months);
  const graceEndsAt = addMonths(endsAt, 0);
  graceEndsAt.setUTCDate(graceEndsAt.getUTCDate() + (tenant.gracePeriodDays || 7));

  const sub = await Subscription.create({
    tenantId: tenant._id,
    planSlug: plan.slug,
    billingCycle: payment.billingCycle,
    status: 'ACTIVE',
    amount: payment.totalAmount,
    startsAt: new Date(),
    endsAt,
    graceEndsAt,
    autoRenew: true,
  });

  payment.status = 'PAID';
  payment.paidAt = new Date();
  payment.subscriptionId = sub._id;
  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature || null;
  await payment.save();

  const invoiceNumber = await nextInvoiceNumber();
  const invoice = await Invoice.create({
    invoiceNumber,
    tenantId: tenant._id,
    paymentId: payment._id,
    cafeName: tenant.name,
    ownerEmail: tenant.ownerEmail,
    billingAddress: [tenant.address, tenant.city, tenant.state, tenant.pinCode].filter(Boolean).join(', '),
    planName: plan.name,
    billingCycle: payment.billingCycle,
    subtotal: payment.subtotal,
    gstRate: plan.gstRate,
    gstAmount: payment.gstAmount,
    totalAmount: payment.totalAmount,
    status: 'PAID',
  });

  tenant.status = 'ACTIVE';
  tenant.currentPlanSlug = plan.slug;
  tenant.subscriptionEndsAt = endsAt;
  tenant.isComplimentary = false;
  await tenant.save();

  sendSubscriptionEmail({
    tenant,
    email: tenant.ownerEmail,
    type: 'PAYMENT_CONFIRMATION',
    subject: `Payment Confirmed — ${invoiceNumber} (${plan.name})`,
    title: 'Subscription Activated! 🎉',
    bodyHtml: `<p>Thank you for subscribing to <strong>NEXORA ${plan.name}</strong> (${payment.billingCycle}).</p>
      <p><strong>Invoice:</strong> ${invoiceNumber}<br/>
      <strong>Amount Paid:</strong> ₹${payment.totalAmount.toFixed(2)} (incl. GST)<br/>
      <strong>Valid Until:</strong> ${endsAt.toDateString()}</p>`,
    ctaUrl: `${env.PUBLIC_APP_URL}/dashboard/subscription`,
  }).catch(() => {});

  return { alreadyProcessed: false, payment, subscription: sub, invoice, tenant };
}
