import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const [,, phoneNumberId, accessToken, wabaIdArg, templateNameArg, templateLangArg, cafeNumberArg] = process.argv;

if (!phoneNumberId || !accessToken) {
  console.error(
    'Usage: node scripts/configure-whatsapp.js <PHONE_NUMBER_ID> <ACCESS_TOKEN> [WABA_ID] [TEMPLATE_NAME] [TEMPLATE_LANG] [CAFE_WHATSAPP_NUMBER]'
  );
  process.exit(1);
}

const envPath = path.resolve(__dirname, '../.env');
if (!fs.existsSync(envPath)) {
  console.error('server/.env not found.');
  process.exit(1);
}

let content = fs.readFileSync(envPath, 'utf8');
const updates = {
  WHATSAPP_ENABLED: 'true',
  WHATSAPP_PHONE_NUMBER_ID: phoneNumberId.trim(),
  WHATSAPP_ACCESS_TOKEN: accessToken.trim(),
  ...(wabaIdArg ? { WHATSAPP_BUSINESS_ACCOUNT_ID: wabaIdArg.trim() } : {}),
  ...(templateNameArg ? { WHATSAPP_TEMPLATE_NAME: templateNameArg.trim() } : {}),
  ...(templateLangArg ? { WHATSAPP_TEMPLATE_LANGUAGE: templateLangArg.trim() } : {}),
  ...(cafeNumberArg ? { WHATSAPP_CAFE_NUMBER: cafeNumberArg.replace(/\D/g, '') } : {}),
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
console.log('Updated server/.env with official WhatsApp Cloud API credentials.');
console.log(`Phone Number ID : ${phoneNumberId.trim()}`);
console.log(`Template Name   : ${(templateNameArg || 'nexora_spin_reward').trim()}`);
console.log('Now run: npm --prefix server run verify:connections');
