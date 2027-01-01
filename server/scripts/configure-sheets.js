import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const [,, jsonPath, spreadsheetId, sheetNameArg] = process.argv;

if (!jsonPath || !spreadsheetId) {
  console.error('Usage: node scripts/configure-sheets.js <path-to-service-account.json> <spreadsheet-id-or-url> [sheet-tab-name]');
  process.exit(1);
}

const resolvedJson = path.resolve(jsonPath);
if (!fs.existsSync(resolvedJson)) {
  console.error(`Service account JSON file not found: ${resolvedJson}`);
  process.exit(1);
}

const creds = JSON.parse(fs.readFileSync(resolvedJson, 'utf8'));
if (!creds.client_email || !creds.private_key) {
  console.error('Invalid service account JSON: missing client_email or private_key.');
  process.exit(1);
}

// Accept either full Google Sheet URL or raw spreadsheet ID
const match = spreadsheetId.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
const cleanId = match ? match[1] : spreadsheetId.trim();
const sheetName = (sheetNameArg || 'Customers').trim();

const envPath = path.resolve(__dirname, '../.env');
if (!fs.existsSync(envPath)) {
  console.error('server/.env not found.');
  process.exit(1);
}

let content = fs.readFileSync(envPath, 'utf8');
const updates = {
  GOOGLE_SHEETS_ENABLED: 'true',
  GOOGLE_SHEETS_SPREADSHEET_ID: cleanId,
  GOOGLE_SHEETS_SHEET_NAME: sheetName,
  GOOGLE_SERVICE_ACCOUNT_EMAIL: creds.client_email,
  GOOGLE_PRIVATE_KEY: `"${creds.private_key.replace(/\r?\n/g, '\\n')}"`,
};

for (const [key, value] of Object.entries(updates)) {
  const regex = new RegExp(`^${key}=.*$`, 'm');
  if (regex.test(content)) {
    content = content.replace(regex, `${key}=${value}`);
  } else {
    content += `\n${key}=${value}`;
  }
}

fs.writeFileSync(envPath, content, 'utf8');
console.log('Updated server/.env with Google Sheets API credentials.');
console.log(`Spreadsheet ID: ${cleanId}`);
console.log(`Sheet Tab     : ${sheetName}`);
console.log(`Service Email : ${creds.client_email}`);
console.log('Now run: npm --prefix server run verify:connections');
