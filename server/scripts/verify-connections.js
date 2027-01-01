import { connectDB, disconnectDB } from '../src/db/connect.js';
import { ensureSeedData } from '../src/services/seed.js';
import { Customer } from '../src/models/Customer.js';
import { Admin } from '../src/models/Admin.js';
import { Settings } from '../src/models/Settings.js';
import { isGoogleSheetsConfigured, isWhatsAppConfigured, env } from '../src/config/env.js';
import { retryPendingSheetsSync, SHEET_HEADERS } from '../src/services/googleSheets.js';
import { google } from 'googleapis';

async function main() {
  console.log('--- NEXORA CAFE Connection Verifier ---');
  await connectDB();
  await ensureSeedData();

  const [adminCount, customerCount, settings] = await Promise.all([
    Admin.countDocuments(),
    Customer.countDocuments(),
    Settings.findById('campaign'),
  ]);

  console.log(`[MongoDB] CONNECTED OK`);
  console.log(`  Database : ${env.MONGODB_URI}`);
  console.log(`  Admins   : ${adminCount}`);
  console.log(`  Customers: ${customerCount}`);
  console.log(`  Campaign : ${settings?.campaignEnabled ? 'ENABLED' : 'PAUSED'} (max 10% OFF, expiry ${settings?.couponExpiryDays}d)`);

  if (!isGoogleSheetsConfigured()) {
    console.log('\n[Google Sheets] NOT CONFIGURED YET');
    console.log('  Fill these keys in server/.env:');
    console.log('    GOOGLE_SHEETS_ENABLED=true');
    console.log('    GOOGLE_SHEETS_SPREADSHEET_ID=<id from sheet URL>');
    console.log('    GOOGLE_SHEETS_SHEET_NAME=Customers');
    console.log('    GOOGLE_SERVICE_ACCOUNT_EMAIL=<client_email from JSON key>');
    console.log('    GOOGLE_PRIVATE_KEY="<private_key from JSON key>"');
  } else {
    console.log('\n[Google Sheets] Testing live API access...');
    const auth = new google.auth.JWT({
      email: env.GOOGLE_SHEETS.SERVICE_ACCOUNT_EMAIL,
      key: env.GOOGLE_SHEETS.PRIVATE_KEY,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    const sheets = google.sheets({ version: 'v4', auth });
    const meta = await sheets.spreadsheets.get({
      spreadsheetId: env.GOOGLE_SHEETS.SPREADSHEET_ID,
      fields: 'properties.title,sheets.properties.title',
    });
    const title = meta.data.properties?.title;
    const tabs = (meta.data.sheets || []).map((s) => s.properties?.title);
    console.log(`  Connected to Sheet: "${title}"`);
    console.log(`  Available Tabs    : ${tabs.join(', ')}`);

    if (!tabs.includes(env.GOOGLE_SHEETS.SHEET_NAME)) {
      console.log(`  Creating missing tab "${env.GOOGLE_SHEETS.SHEET_NAME}"...`);
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: env.GOOGLE_SHEETS.SPREADSHEET_ID,
        requestBody: {
          requests: [{ addSheet: { properties: { title: env.GOOGLE_SHEETS.SHEET_NAME } } }],
        },
      });
    }

    const safeTab = env.GOOGLE_SHEETS.SHEET_NAME.replace(/'/g, "''");
    await sheets.spreadsheets.values.update({
      spreadsheetId: env.GOOGLE_SHEETS.SPREADSHEET_ID,
      range: `'${safeTab}'!A1:L1`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [SHEET_HEADERS] },
    });
    console.log(`  Ensured all 12 header columns in A1:L1!`);

    const syncRes = await retryPendingSheetsSync(100);
    console.log(`  Synced existing records: ${syncRes.synced} synced, ${syncRes.failed} failed (${syncRes.attempted} attempted)`);
  }

  if (!isWhatsAppConfigured()) {
    console.log(`\n[WhatsApp API] NOT CONFIGURED (provider: ${env.WHATSAPP.PROVIDER})`);
    console.log('  Option A — Twilio (No Facebook needed for Sandbox):');
    console.log('    npm --prefix server run configure:twilio <ACCOUNT_SID> <AUTH_TOKEN> whatsapp:+14155238886');
    console.log('  Option B — Meta Cloud API:');
    console.log('    npm --prefix server run configure:whatsapp <PHONE_NUMBER_ID> <ACCESS_TOKEN> <WABA_ID>');
  } else if (env.WHATSAPP.PROVIDER === 'twilio') {
    console.log('\n[WhatsApp API] Testing live Twilio API...');
    const sid = env.WHATSAPP.TWILIO_ACCOUNT_SID;
    const auth = Buffer.from(`${sid}:${env.WHATSAPP.TWILIO_AUTH_TOKEN}`).toString('base64');
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}.json`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('  Twilio API Error:', data?.message || `HTTP ${res.status}`);
    } else {
      console.log(`  Connected Account: ${data.friendly_name || sid} (${data.status})`);
      console.log(`  WhatsApp From    : ${env.WHATSAPP.TWILIO_WHATSAPP_FROM}`);
    }
  } else if (env.WHATSAPP.PROVIDER === 'meta') {
    console.log('\n[WhatsApp Cloud API] Testing live Meta Graph API...');
    const endpoint = `https://graph.facebook.com/${env.WHATSAPP.API_VERSION}/${env.WHATSAPP.PHONE_NUMBER_ID}?fields=display_phone_number,verified_name,quality_rating`;
    const res = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${env.WHATSAPP.ACCESS_TOKEN}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('  WhatsApp API Error:', data?.error?.message || `HTTP ${res.status}`);
    } else {
      console.log(`  Connected Number : ${data.display_phone_number || 'N/A'}`);
      console.log(`  Verified Name    : ${data.verified_name || 'N/A'}`);
      console.log(`  Quality Rating   : ${data.quality_rating || 'N/A'}`);
      console.log(`  Template         : ${env.WHATSAPP.TEMPLATE_NAME} (${env.WHATSAPP.TEMPLATE_LANGUAGE})`);
    }
  } else {
    console.log(`\n[WhatsApp API] Provider "${env.WHATSAPP.PROVIDER}" configured (credentials present).`);
  }
  await disconnectDB();
}

main().catch(async (err) => {
  console.error('[Verify Error]', err?.response?.data?.error?.message || err.message);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
