import { google } from 'googleapis';
import { env, isGoogleSheetsConfigured } from '../config/env.js';
import { Customer } from '../models/Customer.js';
import { formatISTDate, formatISTTime, formatISODateOnly, formatDisplayDate } from '../utils/formatters.js';

export const SHEET_HEADERS = [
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
];

let cachedSheetsClient = null;
let headerEnsured = false;

function getSheetsClient() {
  if (!isGoogleSheetsConfigured()) return null;
  if (cachedSheetsClient) return cachedSheetsClient;

  const auth = new google.auth.JWT({
    email: env.GOOGLE_SHEETS.SERVICE_ACCOUNT_EMAIL,
    key: env.GOOGLE_SHEETS.PRIVATE_KEY,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  cachedSheetsClient = google.sheets({ version: 'v4', auth });
  return cachedSheetsClient;
}

function sheetRange(cells) {
  const safeName = env.GOOGLE_SHEETS.SHEET_NAME.replace(/'/g, "''");
  return `'${safeName}'!${cells}`;
}

// Protect spreadsheet cells against formula injection
function sheetSafe(val) {
  const str = val === null || val === undefined ? '' : String(val);
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

export function buildCustomerSheetRow(customer) {
  return [
    sheetSafe(customer.customerId),
    sheetSafe(formatISTDate(customer.createdAt)),
    sheetSafe(formatISTTime(customer.createdAt)),
    sheetSafe(customer.fullName),
    sheetSafe(customer.mobileNumber),
    sheetSafe(formatISODateOnly(customer.dateOfBirth)),
    customer.hasSpun && customer.winningDiscount !== null ? `${customer.winningDiscount}%` : 'Pending',
    sheetSafe(customer.couponCode || '—'),
    sheetSafe(customer.couponStatus || 'PENDING_SPIN'),
    sheetSafe(customer.couponExpiry ? formatDisplayDate(customer.couponExpiry) : '—'),
    customer.whatsappConsent ? 'YES' : 'NO',
    sheetSafe(customer.whatsappStatus || 'NOT_APPLICABLE'),
  ];
}

async function ensureHeaders(sheets) {
  if (headerEnsured) return;
  const spreadsheetId = env.GOOGLE_SHEETS.SPREADSHEET_ID;
  const targetTab = env.GOOGLE_SHEETS.SHEET_NAME;

  // Auto-create the target tab if the user linked a brand-new blank spreadsheet
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'sheets.properties.title',
  });
  const tabs = (meta.data.sheets || []).map((s) => s.properties?.title);
  if (!tabs.includes(targetTab)) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title: targetTab } } }],
      },
    });
  }

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: sheetRange('A1:L1'),
  });
  const existing = res.data.values?.[0] || [];
  if (existing.length < SHEET_HEADERS.length || existing[0] !== SHEET_HEADERS[0]) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: sheetRange('A1:L1'),
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [SHEET_HEADERS] },
    });
  }
  headerEnsured = true;
}

async function findRowNumberByCustomerId(sheets, customerId) {
  const spreadsheetId = env.GOOGLE_SHEETS.SPREADSHEET_ID;
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: sheetRange('A:A'),
  });
  const rows = res.data.values || [];
  for (let i = 1; i < rows.length; i += 1) {
    if (String(rows[i]?.[0] || '').trim() === customerId) {
      return i + 1; // 1-indexed spreadsheet row number
    }
  }
  return null;
}

/**
 * Syncs a customer document to Google Sheets (idempotent: updates existing row if found, appends otherwise).
 * Never throws to callers; records sync state in MongoDB for reliable retry.
 */
export async function syncCustomerToSheets(customerOrId) {
  const customer =
    typeof customerOrId === 'string' ? await Customer.findById(customerOrId) : customerOrId;
  if (!customer) return { ok: false, status: 'NOT_FOUND' };

  if (!isGoogleSheetsConfigured()) {
    await Customer.updateOne(
      { _id: customer._id },
      {
        $set: {
          sheetsSyncStatus: 'NOT_CONFIGURED',
          sheetsLastError: 'Google Sheets API credentials are not configured in server environment.',
        },
      }
    );
    return { ok: false, status: 'NOT_CONFIGURED' };
  }

  try {
    const sheets = getSheetsClient();
    const spreadsheetId = env.GOOGLE_SHEETS.SPREADSHEET_ID;
    await ensureHeaders(sheets);

    const rowValues = buildCustomerSheetRow(customer);
    let rowNumber = customer.sheetsRowNumber;

    // Double-check against Column A to guarantee no duplicate rows ever
    if (!rowNumber) {
      rowNumber = await findRowNumberByCustomerId(sheets, customer.customerId);
    }

    if (rowNumber && rowNumber >= 2) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: sheetRange(`A${rowNumber}:L${rowNumber}`),
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [rowValues] },
      });
    } else {
      const appendRes = await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: sheetRange('A:L'),
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [rowValues] },
      });

      const updatedRange = appendRes.data.updates?.updatedRange || '';
      const match = updatedRange.match(/![A-Z]+(\d+):/);
      if (match) {
        rowNumber = Number(match[1]);
      } else {
        rowNumber = await findRowNumberByCustomerId(sheets, customer.customerId);
      }
    }

    await Customer.updateOne(
      { _id: customer._id },
      {
        $set: {
          sheetsRowNumber: rowNumber || null,
          sheetsSyncStatus: 'SYNCED',
          sheetsLastSyncedAt: new Date(),
          sheetsLastError: null,
        },
        $inc: { sheetsSyncAttempts: 1 },
      }
    );

    return { ok: true, status: 'SYNCED', rowNumber };
  } catch (err) {
    const message = err?.response?.data?.error?.message || err?.message || 'Google Sheets sync error';
    console.error(`[Sheets] Sync failed for ${customer.customerId}:`, message);
    await Customer.updateOne(
      { _id: customer._id },
      {
        $set: {
          sheetsSyncStatus: 'FAILED',
          sheetsLastError: String(message).slice(0, 400),
        },
        $inc: { sheetsSyncAttempts: 1 },
      }
    );
    return { ok: false, status: 'FAILED', error: message };
  }
}

/**
 * Retries all pending or failed Google Sheets rows in small batches.
 */
export async function retryPendingSheetsSync(limit = 20) {
  if (!isGoogleSheetsConfigured()) {
    return { attempted: 0, synced: 0, failed: 0, configured: false };
  }

  const pending = await Customer.find({
    sheetsSyncStatus: { $in: ['PENDING', 'FAILED'] },
  })
    .sort({ updatedAt: 1 })
    .limit(limit);

  let synced = 0;
  let failed = 0;

  for (const doc of pending) {
    const result = await syncCustomerToSheets(doc);
    if (result.ok) synced += 1;
    else failed += 1;
  }

  return { attempted: pending.length, synced, failed, configured: true };
}

let retryTimer = null;

export function startSheetsRetryWorker() {
  if (retryTimer || !isGoogleSheetsConfigured()) return;
  retryTimer = setInterval(async () => {
    try {
      const result = await retryPendingSheetsSync(15);
      if (result.attempted > 0) {
        console.log(`[Sheets Worker] Retried ${result.attempted}: ${result.synced} synced, ${result.failed} failed`);
      }
    } catch (err) {
      console.error('[Sheets Worker] Error:', err.message);
    }
  }, env.SHEETS_RETRY_INTERVAL_MS);
  if (retryTimer.unref) retryTimer.unref();
}

export function stopSheetsRetryWorker() {
  if (retryTimer) {
    clearInterval(retryTimer);
    retryTimer = null;
  }
}

export function getSheetsHealthStatus() {
  return {
    configured: isGoogleSheetsConfigured(),
    sheetName: env.GOOGLE_SHEETS.SHEET_NAME,
    spreadsheetLinked: Boolean(env.GOOGLE_SHEETS.SPREADSHEET_ID),
  };
}
