import { SubscriptionPlan, Payment } from '../models/billing.js';
import {
  CYCLE_MONTHS,
  isRazorpayConfigured,
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
  activatePaidSubscription,
} from '../services/billingService.js';
import { env } from '../config/env.js';

export async function createCheckoutOrder(req, res, next) {
  try {
    const tenantId = req.tenantId;
    if (!tenantId) return res.status(403).json({ success: false, message: 'Tenant account required.' });

    const { planSlug, billingCycle = 'monthly' } = req.body || {};
    if (!CYCLE_MONTHS[billingCycle]) {
      return res.status(400).json({ success: false, message: 'Invalid billing cycle.' });
    }
    const plan = await SubscriptionPlan.findOne({ slug: planSlug, isActive: true });
    if (!plan) return res.status(404).json({ success: false, message: 'Selected plan not found.' });

    const subtotal = Number(plan.pricing[billingCycle]);
    const gstAmount = Math.round(((subtotal * (plan.gstRate || 18)) / 100) * 100) / 100;
    const totalAmount = Math.round((subtotal + gstAmount) * 100) / 100;

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        code: 'RAZORPAY_NOT_CONFIGURED',
        message: 'Razorpay credentials are not configured on the server yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment variables.',
      });
    }

    const order = await createRazorpayOrder({
      amountInInr: totalAmount,
      receipt: `nx_${tenantId.toString().slice(-6)}_${Date.now().toString().slice(-6)}`,
      notes: {
        tenantId: tenantId.toString(),
        planSlug: plan.slug,
        billingCycle,
      },
    });

    const payment = await Payment.create({
      tenantId,
      planSlug: plan.slug,
      billingCycle,
      subtotal,
      gstAmount,
      totalAmount,
      provider: 'razorpay',
      razorpayOrderId: order.id,
      status: 'CREATED',
    });

    return res.status(201).json({
      success: true,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      paymentId: payment._id,
      keyId: env.RAZORPAY_KEY_ID,
      breakdown: { subtotal, gstRate: plan.gstRate, gstAmount, totalAmount },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyCheckoutPayment(req, res, next) {
  try {
    const tenantId = req.tenantId;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Missing Razorpay payment verification fields.' });
    }

    const valid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!valid) {
      await Payment.updateOne(
        { razorpayOrderId: razorpay_order_id, tenantId },
        { $set: { status: 'FAILED', failureReason: 'Invalid payment signature.' } }
      );
      return res.status(400).json({ success: false, message: 'Payment signature verification failed.' });
    }

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, tenantId });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment order not found.' });

    const result = await activatePaidSubscription({
      payment,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    return res.json({
      success: true,
      message: 'Payment verified & subscription activated!',
      invoice: result.invoice,
      tenant: result.tenant,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleRazorpayWebhook(req, res) {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body || {});
    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;

    if (event === 'payment.captured' && entity?.order_id) {
      const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
      if (payment) {
        await activatePaidSubscription({
          payment,
          razorpayPaymentId: entity.id,
          razorpaySignature: signature,
        });
      }
    } else if (event === 'payment.failed' && entity?.order_id) {
      await Payment.updateOne(
        { razorpayOrderId: entity.order_id },
        { $set: { status: 'FAILED', failureReason: entity.error_description || 'Payment failed' } }
      );
    }

    return res.json({ received: true });
  } catch (err) {
    console.error('[Razorpay Webhook] Error:', err.message);
    return res.status(500).json({ success: false });
  }
}
