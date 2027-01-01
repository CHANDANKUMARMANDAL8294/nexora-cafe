import { getCampaignSettings, ALLOWED_DISCOUNTS, MAX_ALLOWED_DISCOUNT } from '../models/Settings.js';
import { Customer } from '../models/Customer.js';
import { env } from '../config/env.js';
import { syncCustomerToSheets } from '../services/googleSheets.js';

export async function getHealth(_req, res) {
  res.json({
    success: true,
    service: 'NEXORA CAFE API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
}

export async function getPublicCampaignConfig(_req, res, next) {
  try {
    const settings = await getCampaignSettings();
    res.json({
      success: true,
      campaign: {
        enabled: settings.campaignEnabled,
        title: settings.campaignTitle,
        maxDiscount: MAX_ALLOWED_DISCOUNT,
        // Note: Only expose labels & discounts publicly — keep probabilities private to admin!
        segments: ALLOWED_DISCOUNTS.map((discount) => {
          const found = settings.probabilities.find((p) => p.discount === discount);
          return {
            discount,
            label: found?.label || `${discount}% OFF`,
          };
        }),
        couponExpiryDays: settings.couponExpiryDays,
        minPurchaseAmount: settings.minPurchaseAmount,
        redemptionRules: settings.redemptionRules,
        publicAppUrl: env.PUBLIC_APP_URL,
        cafeWhatsAppNumber: env.WHATSAPP.CAFE_NUMBER || null,
      },
    });
  } catch (err) {
    next(err);
  }
}

// Official Meta WhatsApp Cloud API webhook verification
export function verifyWhatsAppWebhook(req, res) {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && env.WHATSAPP.WEBHOOK_VERIFY_TOKEN && token === env.WHATSAPP.WEBHOOK_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.status(403).json({ success: false, message: 'Webhook verification failed.' });
}

// Official Meta WhatsApp Cloud API delivery status callback
export async function handleWhatsAppWebhook(req, res) {
  // Acknowledge immediately as required by Meta Cloud API
  res.sendStatus(200);

  try {
    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const change of entry?.changes || []) {
        const statuses = change?.value?.statuses || [];
        for (const st of statuses) {
          const messageId = st?.id;
          const rawStatus = String(st?.status || '').toUpperCase();
          if (!messageId) continue;

          const mappedStatus = ['SENT', 'DELIVERED', 'READ', 'FAILED'].includes(rawStatus)
            ? rawStatus
            : null;
          if (!mappedStatus) continue;

          const errorMsg = st?.errors?.[0]?.title || st?.errors?.[0]?.message || null;
          const customer = await Customer.findOneAndUpdate(
            { whatsappMessageId: messageId },
            {
              $set: {
                whatsappStatus: mappedStatus,
                ...(errorMsg ? { whatsappLastError: String(errorMsg).slice(0, 400) } : {}),
              },
            },
            { new: true }
          );

          if (customer) {
            syncCustomerToSheets(customer).catch(() => {});
          }
        }
      }
    }
  } catch (err) {
    console.error('[WhatsApp Webhook] Processing error:', err.message);
  }
}
