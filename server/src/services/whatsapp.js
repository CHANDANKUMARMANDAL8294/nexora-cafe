import { env, isWhatsAppConfigured } from '../config/env.js';
import { Customer } from '../models/Customer.js';
import { formatDisplayDate } from '../utils/formatters.js';

function buildRewardMessageText(customer, expiryText) {
  return [
    `Hello ${customer.fullName}! ☕`,
    '',
    'Welcome to NEXORA CAFE!',
    '',
    `Congratulations! You have won ${customer.winningDiscount}% OFF on your next cafe visit.`,
    '',
    `Your Exclusive Coupon Code: ${customer.couponCode}`,
    '',
    'Show this coupon at NEXORA CAFE to redeem your reward.',
    '',
    `Hurry! Your coupon is valid until ${expiryText}.`,
    '',
    'Thank you for choosing NEXORA CAFE. We look forward to serving you!',
    '',
    'Enjoy your coffee! ❤️',
  ].join('\n');
}

async function sendViaMeta(customer, expiryText) {
  const recipient = `91${customer.mobileNumber}`;
  const endpoint = `https://graph.facebook.com/${env.WHATSAPP.API_VERSION}/${env.WHATSAPP.PHONE_NUMBER_ID}/messages`;

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: recipient,
    type: 'template',
    template: {
      name: env.WHATSAPP.TEMPLATE_NAME,
      language: { code: env.WHATSAPP.TEMPLATE_LANGUAGE },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: customer.fullName },
            { type: 'text', text: String(customer.winningDiscount) },
            { type: 'text', text: customer.couponCode },
            { type: 'text', text: expiryText },
          ],
        },
      ],
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.WHATSAPP.ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `Meta WhatsApp Cloud API returned HTTP ${response.status}`);
  }
  return data?.messages?.[0]?.id || null;
}

async function sendViaTwilio(customer, expiryText) {
  const sid = env.WHATSAPP.TWILIO_ACCOUNT_SID;
  const authToken = env.WHATSAPP.TWILIO_AUTH_TOKEN;
  const from = env.WHATSAPP.TWILIO_WHATSAPP_FROM.startsWith('whatsapp:')
    ? env.WHATSAPP.TWILIO_WHATSAPP_FROM
    : `whatsapp:${env.WHATSAPP.TWILIO_WHATSAPP_FROM}`;
  const to = `whatsapp:+91${customer.mobileNumber}`;
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;

  const params = { From: from, To: to };

  if (env.WHATSAPP.TWILIO_CONTENT_SID) {
    params.ContentSid = env.WHATSAPP.TWILIO_CONTENT_SID;
    if (env.WHATSAPP.TWILIO_TEMPLATE_MODE === 'none') {
      // Static pre-built Twilio Trial sandbox template (no variables)
    } else if (env.WHATSAPP.TWILIO_TEMPLATE_MODE === '2var') {
      params.ContentVariables = JSON.stringify({
        1: `${customer.winningDiscount}% OFF (${customer.couponCode})`,
        2: `valid until ${expiryText}`,
      });
    } else if (env.WHATSAPP.TWILIO_TEMPLATE_MODE === '1var') {
      params.ContentVariables = JSON.stringify({
        1: `${customer.fullName}, you won ${customer.winningDiscount}% OFF! Code: ${customer.couponCode} (valid until ${expiryText})`,
      });
    } else {
      // Standard 4-variable NEXORA template ({{1}}=name, {{2}}=discount, {{3}}=code, {{4}}=expiry)
      params.ContentVariables = JSON.stringify({
        1: customer.fullName,
        2: String(customer.winningDiscount),
        3: customer.couponCode,
        4: expiryText,
      });
    }
  } else {
    params.Body = buildRewardMessageText(customer, expiryText);
  }

  const body = new URLSearchParams(params);

  const basicAuth = Buffer.from(`${sid}:${authToken}`).toString('base64');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.message || `Twilio WhatsApp API returned HTTP ${response.status}`);
  }
  return data?.sid || null;
}

async function sendViaAiSensy(customer, expiryText) {
  const endpoint = 'https://backend.aisensy.com/campaign/t1/api/v2';
  const payload = {
    apiKey: env.WHATSAPP.AISENSY_API_KEY,
    campaignName: env.WHATSAPP.AISENSY_CAMPAIGN_NAME,
    destination: `91${customer.mobileNumber}`,
    userName: customer.fullName,
    templateParams: [
      customer.fullName,
      String(customer.winningDiscount),
      customer.couponCode,
      expiryText,
    ],
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) {
    throw new Error(data?.message || `AiSensy API returned HTTP ${response.status}`);
  }
  return data?.submitted_message_id || data?.id || null;
}

async function sendViaInterakt(customer, expiryText) {
  const endpoint = 'https://api.interakt.ai/v1/public/message/';
  const payload = {
    countryCode: '+91',
    phoneNumber: customer.mobileNumber,
    type: 'Template',
    template: {
      name: env.WHATSAPP.TEMPLATE_NAME,
      languageCode: env.WHATSAPP.TEMPLATE_LANGUAGE,
      bodyValues: [
        customer.fullName,
        String(customer.winningDiscount),
        customer.couponCode,
        expiryText,
      ],
    },
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${env.WHATSAPP.INTERAKT_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.result === false) {
    throw new Error(data?.message || `Interakt API returned HTTP ${response.status}`);
  }
  return data?.id || null;
}

/**
 * Sends a reward message via the configured OFFICIAL WhatsApp Business API provider
 * ('meta' | 'twilio' | 'aisensy' | 'interakt').
 * Never uses unofficial automation libraries and NEVER fakes delivery when unconfigured.
 */
export async function sendSpinRewardWhatsApp(customer) {
  if (!customer.whatsappConsent) {
    await Customer.updateOne(
      { _id: customer._id },
      { $set: { whatsappStatus: 'NO_CONSENT', whatsappLastError: null } }
    );
    return { ok: false, status: 'NO_CONSENT', reason: 'Customer did not opt in to WhatsApp promotional messages.' };
  }

  if (customer.winningDiscount <= 0) {
    await Customer.updateOne(
      { _id: customer._id },
      { $set: { whatsappStatus: 'NOT_APPLICABLE', whatsappLastError: null } }
    );
    return { ok: false, status: 'NOT_APPLICABLE', reason: 'No discount reward to send for 0% spin.' };
  }

  if (!isWhatsAppConfigured()) {
    await Customer.updateOne(
      { _id: customer._id },
      {
        $set: {
          whatsappStatus: 'NOT_CONFIGURED',
          whatsappLastError: `WhatsApp provider (${env.WHATSAPP.PROVIDER}) credentials are not configured in server .env.`,
        },
      }
    );
    return {
      ok: false,
      status: 'NOT_CONFIGURED',
      reason: 'WhatsApp API credentials are not configured in server .env.',
    };
  }

  const expiryText = formatDisplayDate(customer.couponExpiry);
  const provider = env.WHATSAPP.PROVIDER;

  try {
    let messageId = null;
    if (provider === 'twilio') {
      messageId = await sendViaTwilio(customer, expiryText);
    } else if (provider === 'aisensy') {
      messageId = await sendViaAiSensy(customer, expiryText);
    } else if (provider === 'interakt') {
      messageId = await sendViaInterakt(customer, expiryText);
    } else {
      messageId = await sendViaMeta(customer, expiryText);
    }

    await Customer.updateOne(
      { _id: customer._id },
      {
        $set: {
          whatsappStatus: 'SENT',
          whatsappMessageId: messageId,
          whatsappLastSentAt: new Date(),
          whatsappLastError: null,
        },
      }
    );

    return { ok: true, status: 'SENT', provider, messageId };
  } catch (err) {
    const message = err?.message || `Network error while contacting ${provider} WhatsApp API`;
    console.error(`[WhatsApp:${provider}] Failed for ${customer.customerId}:`, message);
    await Customer.updateOne(
      { _id: customer._id },
      {
        $set: {
          whatsappStatus: 'FAILED',
          whatsappLastError: String(message).slice(0, 400),
        },
      }
    );
    return { ok: false, status: 'FAILED', provider, error: message };
  }
}

export function getWhatsAppHealthStatus() {
  return {
    configured: isWhatsAppConfigured(),
    provider: env.WHATSAPP.PROVIDER,
    apiVersion: env.WHATSAPP.API_VERSION,
    templateName:
      env.WHATSAPP.PROVIDER === 'aisensy'
        ? env.WHATSAPP.AISENSY_CAMPAIGN_NAME
        : env.WHATSAPP.TEMPLATE_NAME,
    templateLanguage: env.WHATSAPP.TEMPLATE_LANGUAGE,
  };
}
