import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const [,, accountSid, authToken, fromNumberArg, contentSidArg, templateModeArg] = process.argv;

if (!accountSid || !authToken) {
  console.error(
    'Usage: node scripts/configure-twilio.js <TWILIO_ACCOUNT_SID> <TWILIO_AUTH_TOKEN> [TWILIO_WHATSAPP_FROM]'
  );
  process.exit(1);
}

const envPath = path.resolve(__dirname, '../.env');
if (!fs.existsSync(envPath)) {
  console.error('server/.env not found.');
  process.exit(1);
}

const rawFrom = (fromNumberArg || 'whatsapp:+14155238886').trim();
const fromFormatted = rawFrom.startsWith('whatsapp:') ? rawFrom : `whatsapp:${rawFrom}`;

let content = fs.readFileSync(envPath, 'utf8');
const updates = {
  WHATSAPP_ENABLED: 'true',
  WHATSAPP_PROVIDER: 'twilio',
  TWILIO_ACCOUNT_SID: accountSid.trim(),
  TWILIO_AUTH_TOKEN: authToken.trim(),
  TWILIO_WHATSAPP_FROM: fromFormatted,
  ...(contentSidArg ? { TWILIO_CONTENT_SID: contentSidArg.trim() } : {}),
  ...(templateModeArg ? { TWILIO_TEMPLATE_MODE: templateModeArg.trim() } : {}),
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
console.log('Updated server/.env with official Twilio WhatsApp API credentials!');
console.log(`Account SID   : ${accountSid.trim()}`);
console.log(`WhatsApp From : ${fromFormatted}`);
console.log('Now run: npm --prefix server run verify:connections');
