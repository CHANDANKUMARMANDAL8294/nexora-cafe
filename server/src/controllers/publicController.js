import { getCampaignSettings, ALLOWED_DISCOUNTS, MAX_ALLOWED_DISCOUNT } from '../models/Settings.js';
import { Customer } from '../models/Customer.js';
import { Notification } from '../models/saasEntities.js';
import { env } from '../config/env.js';
import { syncCustomerToSheets } from '../services/googleSheets.js';
import { sendTransactionalEmail } from '../services/emailService.js';
import { cleanString } from '../utils/validators.js';

export async function submitContactInquiry(req, res, next) {
  try {
    const name = cleanString(req.body?.name);
    const email = String(req.body?.email || '').trim().toLowerCase();
    const cafe = cleanString(req.body?.cafe || '');
    const message = cleanString(req.body?.message);

    if (name.length < 2) return res.status(400).json({ success: false, message: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (message.length < 5) return res.status(400).json({ success: false, message: 'Please enter a short message.' });

    const ownerEmail = process.env.CONTACT_EMAIL || 'thechandankumarofficial@gmail.com';

    await Notification.create({
      title: `New Onboarding Inquiry: ${cafe || name}`,
      message: `${name} (${email})${cafe ? ` — ${cafe}` : ''}: ${message}`,
      severity: 'info',
    });

    const mailRes = await sendTransactionalEmail({
      to: ownerEmail,
      type: 'CAFE_WELCOME',
      subject: `New NEXORA Inquiry from ${name}${cafe ? ` (${cafe})` : ''}`,
      html: `<h2>New NEXORA Cafe Onboarding Inquiry</h2>
        <p><strong>Name:</strong> ${name}<br/>
        <strong>Email:</strong> ${email}<br/>
        <strong>Cafe Name:</strong> ${cafe || 'Not specified'}</p>
        <p><strong>Message:</strong><br/>${message}</p>`,
      text: `Name: ${name}\nEmail: ${email}\nCafe: ${cafe}\nMessage: ${message}`,
    });

    return res.status(201).json({
      success: true,
      emailStatus: mailRes.status,
      message:
        mailRes.ok
          ? 'Inquiry sent! Our team will contact you shortly.'
          : 'Inquiry saved! You can also message us directly on WhatsApp (+91 8294351636) for instant onboarding.',
    });
  } catch (err) {
    next(err);
  }
}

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
