import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

// Ephemeral random secrets ONLY for local dev when .env omits them; never hardcoded static strings.
const devAdminFallback = crypto.randomBytes(48).toString('hex');
const devCustomerFallback = crypto.randomBytes(48).toString('hex');

if (isProd) {
  const required = ['MONGODB_URI', 'JWT_ADMIN_SECRET', 'JWT_CUSTOMER_SECRET'];
  const missing = required.filter((k) => !process.env[k] || process.env[k].trim().length < 16);
  if (missing.length > 0) {
    throw new Error(`Missing or weak required production env vars: ${missing.join(', ')}`);
  }
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: isProd,
  PORT: Number(process.env.PORT) || 5000,
  CLIENT_URL: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  PUBLIC_APP_URL: (process.env.PUBLIC_APP_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  COOKIE_SECURE: process.env.COOKIE_SECURE === 'true' || (isProd && process.env.COOKIE_SECURE !== 'false'),
  USE_IN_MEMORY_DB: process.env.USE_IN_MEMORY_DB === 'true',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nexora_cafe',
  JWT_ADMIN_SECRET: process.env.JWT_ADMIN_SECRET || devAdminFallback,
  JWT_CUSTOMER_SECRET: process.env.JWT_CUSTOMER_SECRET || devCustomerFallback,
  ADMIN_EMAIL: (process.env.ADMIN_EMAIL || 'admin@nexoracafe.com').toLowerCase().trim(),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  ADMIN_NAME: process.env.ADMIN_NAME || 'NEXORA Admin',
  STAFF_EMAIL: (process.env.STAFF_EMAIL || 'staff@nexoracafe.com').toLowerCase().trim(),
  STAFF_PASSWORD: process.env.STAFF_PASSWORD || '',
  STAFF_NAME: process.env.STAFF_NAME || 'NEXORA Staff',
  // SaaS Platform Super Admin
  SUPER_ADMIN_EMAIL: (process.env.SUPER_ADMIN_EMAIL || process.env.ADMIN_EMAIL || 'superadmin@nexora.com').toLowerCase().trim(),
  SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '',
  SUPER_ADMIN_NAME: process.env.SUPER_ADMIN_NAME || 'NEXORA Platform Owner',
  PLATFORM_DOMAIN: (process.env.PLATFORM_DOMAIN || 'nexora.com').toLowerCase().trim(),
  CREDENTIALS_ENCRYPTION_KEY: process.env.CREDENTIALS_ENCRYPTION_KEY || '',
  // Transactional Email (Resend)
  RESEND_API_KEY: process.env.RESEND_API_KEY || '',
  EMAIL_FROM: process.env.EMAIL_FROM || 'NEXORA <noreply@nexora.com>',
  // Razorpay Billing (India)
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  // Per-Tenant Google OAuth 2.0
  GOOGLE_OAUTH_CLIENT_ID: process.env.GOOGLE_OAUTH_CLIENT_ID || '',
  GOOGLE_OAUTH_CLIENT_SECRET: process.env.GOOGLE_OAUTH_CLIENT_SECRET || '',
  GOOGLE_OAUTH_REDIRECT_URI: process.env.GOOGLE_OAUTH_REDIRECT_URI || '',
  DEFAULT_COUPON_EXPIRY_DAYS: Math.min(365, Math.max(1, Number(process.env.DEFAULT_COUPON_EXPIRY_DAYS) || 14)),
  DEFAULT_MIN_PURCHASE_AMOUNT: Math.max(0, Number(process.env.DEFAULT_MIN_PURCHASE_AMOUNT) || 299),
  SHEETS_RETRY_INTERVAL_MS: Math.max(15000, Number(process.env.SHEETS_RETRY_INTERVAL_MS) || 60000),
  GOOGLE_SHEETS: {
    ENABLED: process.env.GOOGLE_SHEETS_ENABLED === 'true',
    SPREADSHEET_ID: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || '',
    SHEET_NAME: process.env.GOOGLE_SHEETS_SHEET_NAME || 'Customers',
    SERVICE_ACCOUNT_EMAIL: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '',
    PRIVATE_KEY: (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
  },
  WHATSAPP: {
    ENABLED: process.env.WHATSAPP_ENABLED === 'true',
    // Supported official providers: 'meta' | 'twilio' | 'aisensy' | 'interakt'
    PROVIDER: (process.env.WHATSAPP_PROVIDER || 'meta').toLowerCase().trim(),
    API_VERSION: process.env.WHATSAPP_API_VERSION || 'v21.0',
    PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    BUSINESS_ACCOUNT_ID: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '',
    ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN || '',
    TEMPLATE_NAME: process.env.WHATSAPP_TEMPLATE_NAME || 'nexora_spin_reward',
    TEMPLATE_LANGUAGE: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en',
    WEBHOOK_VERIFY_TOKEN: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '',
    CAFE_NUMBER: (process.env.WHATSAPP_CAFE_NUMBER || '').replace(/\D/g, ''),
    // Official Twilio WhatsApp API (works without Facebook account via Sandbox for instant testing)
    TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
    TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
    TWILIO_WHATSAPP_FROM: process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886',
    TWILIO_CONTENT_SID: process.env.TWILIO_CONTENT_SID || '',
    // Optional: set to 'custom' (4 vars) or 'appointment' (2 vars) when using Twilio pre-built Trial templates
    TWILIO_TEMPLATE_MODE: (process.env.TWILIO_TEMPLATE_MODE || 'auto').toLowerCase().trim(),
    // Official Indian BSPs (AiSensy / Interakt)
    AISENSY_API_KEY: process.env.AISENSY_API_KEY || '',
    AISENSY_CAMPAIGN_NAME: process.env.AISENSY_CAMPAIGN_NAME || 'nexora_spin_reward',
    INTERAKT_API_KEY: process.env.INTERAKT_API_KEY || '',
  },
};

export function isGoogleSheetsConfigured() {
  const { ENABLED, SPREADSHEET_ID, SERVICE_ACCOUNT_EMAIL, PRIVATE_KEY } = env.GOOGLE_SHEETS;
  return Boolean(ENABLED && SPREADSHEET_ID && SERVICE_ACCOUNT_EMAIL && PRIVATE_KEY);
}

export function isWhatsAppConfigured() {
  const w = env.WHATSAPP;
  if (!w.ENABLED) return false;
  if (w.PROVIDER === 'twilio') {
    return Boolean(w.TWILIO_ACCOUNT_SID && w.TWILIO_AUTH_TOKEN && w.TWILIO_WHATSAPP_FROM);
  }
  if (w.PROVIDER === 'aisensy') {
    return Boolean(w.AISENSY_API_KEY && w.AISENSY_CAMPAIGN_NAME);
  }
  if (w.PROVIDER === 'interakt') {
    return Boolean(w.INTERAKT_API_KEY && w.TEMPLATE_NAME);
  }
  return Boolean(w.PHONE_NUMBER_ID && w.ACCESS_TOKEN && w.TEMPLATE_NAME);
}
