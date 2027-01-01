# NEXORA CAFE — QR-Based Spin & Win Loyalty Platform

A full-stack, mobile-first loyalty website for **NEXORA CAFE** featuring a QR code customer entry experience, validated customer registration, tamper-proof server-side Spin & Win reward wheel (strictly capped at **10% max discount**), unique coupon generation, **Google Sheets API** ledger syncing with retry handling, official **WhatsApp Cloud API** template messaging, a protected **Admin Dashboard**, and a **Staff Coupon Verification Console**.

---

## Architecture Overview

```
d:\CAFE WEBSITE\
├── client/                  # React + Vite + Tailwind CSS + Framer Motion + Lucide React
│   ├── public/images/       # Bespoke luxury cafe photography
│   └── src/
│       ├── components/      # SpinWheel, Navbar, Footer, QrCodeModal, StatusBadge, etc.
│       ├── context/         # CustomerContext & AdminContext
│       ├── lib/             # API client & helpers
│       └── pages/           # All 9 required pages
├── server/                  # Node.js + Express + Mongoose (MongoDB)
│   ├── src/
│   │   ├── config/          # Validated env config
│   │   ├── controllers/     # Public, Customer, Coupon & Admin controllers
│   │   ├── middleware/      # JWT auth, customer session, rate limiters, sanitization
│   │   ├── models/          # Customer, Admin, Settings (hard-capped <= 10% discount)
│   │   ├── routes/          # Express route modules
│   │   ├── services/        # rewardEngine, couponService, googleSheets, whatsapp, seed
│   │   └── utils/           # Indian mobile / DOB / probability validators & formatters
│   └── test/                # Automated API & race-condition integration tests
├── .env.example
└── package.json
```

### All 9 Implemented Pages

| Route | Page | Access |
|-------|------|--------|
| `/` | Customer Landing Page ("Welcome to NEXORA!") | Public |
| `/register` | Customer Registration & Returning Guest Recovery | Public |
| `/spin` | Animated Spin & Win Wheel (Server-Backed) | Registered Customer |
| `/result` | Discount Result & Celebration Screen | Spun Customer |
| `/coupon/:code` | Full Digital Coupon Pass (QR + Copy + WhatsApp Share) | Coupon Owner |
| `/privacy` | Privacy Policy | Public |
| `/admin/login` | Admin & Staff Login | Public |
| `/admin` | Admin Dashboard (Analytics, Table, CSV, Settings, Team, QR Tent) | Admin Only |
| `/verify` | Staff Coupon Verification & One-Time Redemption Console | Staff & Admin |

---

## Key Security & Business Guarantees

- **Max Discount Ceiling = 10%**: Enforced in the Mongoose schema (`max: 10`), reward engine, and admin settings validator. Even an admin request trying to set a segment above 10% is rejected with HTTP 400.
- **Tamper-Proof Spins**: The frontend never chooses the reward. The backend picks the weighted discount using `crypto.randomInt`, then locks the spin atomically via `Customer.findOneAndUpdate({ _id, hasSpun: false }, ...)`. Concurrent double clicks or multiple browser tabs cannot spin twice.
- **One Account Per Indian Mobile**: Validated strictly against `/^[6-9]\d{9}$/` on both frontend and backend with a unique MongoDB index. Returning customers can recover their pass only by matching **both** Mobile Number and Date of Birth.
- **One-Time Coupon Redemption**: Atomic `findOneAndUpdate` checking `couponStatus: 'ACTIVE'` and `couponExpiry >= now` prevents double redemption even under simultaneous requests.
- **Honest Integration Reporting**: If Google Sheets or WhatsApp Cloud API credentials are missing, status is explicitly recorded as `NOT_CONFIGURED` (development mode) — messages are **never** falsely reported as delivered.
- **No Exposed Secrets**: All credentials stay strictly server-side in `server/.env`.

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js 20+ (tested on Node 22)
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas)), **or** set `USE_IN_MEMORY_DB=true` in `server/.env` for instant local testing without installing MongoDB.

### 2. Install Dependencies
```bash
npm run install:all
```

### 3. Configure Environment Variables
Copy the example files:
```bash
copy server\.env.example server\.env
copy client\.env.example client\.env
```
In `server/.env`, set at minimum:
- `MONGODB_URI` (or `USE_IN_MEMORY_DB=true` for zero-setup dev)
- `JWT_ADMIN_SECRET` & `JWT_CUSTOMER_SECRET` (strong random 32+ char strings)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`
- Optional `STAFF_EMAIL` & `STAFF_PASSWORD`

### 4. Run Both Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Vite proxies `/api` requests automatically to `http://localhost:5000`.

### 5. Run Automated Tests
```bash
npm run test:server
```

---

## Google Sheets API Setup (12-Column Live Sync)

The backend automatically appends a row on registration and updates **the same row** after spin, WhatsApp delivery update, and coupon redemption using these exact 12 columns:

1. `Customer ID`
2. `Registration Date`
3. `Registration Time`
4. `Customer Name`
5. `Mobile Number`
6. `Date of Birth`
7. `Winning Discount`
8. `Coupon Code`
9. `Coupon Status`
10. `Coupon Expiry`
11. `WhatsApp Consent`
12. `WhatsApp Message Status`

### Steps to Enable
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create a project.
2. Enable **Google Sheets API**.
3. Go to **IAM & Admin → Service Accounts**, create a service account, and generate a **JSON key**.
4. Create a Google Sheet with a tab named `Customers` (or customize `GOOGLE_SHEETS_SHEET_NAME`).
5. Click **Share** on the sheet and grant **Editor** access to the `client_email` from the JSON key.
6. Set in `server/.env`:
   ```env
   GOOGLE_SHEETS_ENABLED=true
   GOOGLE_SHEETS_SPREADSHEET_ID=your_spreadsheet_id_from_url
   GOOGLE_SHEETS_SHEET_NAME=Customers
   GOOGLE_SERVICE_ACCOUNT_EMAIL=your-sa@project.iam.gserviceaccount.com
   GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```

If Google Sheets is temporarily unreachable, rows are saved in MongoDB with status `FAILED` and automatically retried every 60 seconds by the background worker. Admins can also click **Sync Pending Rows Now** in the dashboard.

---

## WhatsApp Business Cloud API Setup (Official Meta API)

This project uses Meta's official **WhatsApp Cloud API** (`graph.facebook.com`) with approved template messages. No unofficial automation libraries are used.

### Steps to Enable
1. Create a Meta App at [developers.facebook.com](https://developers.facebook.com/) and add the **WhatsApp** product.
2. Note your **Phone Number ID** and **WhatsApp Business Account ID**.
3. Create a **System User** in Meta Business Suite with `whatsapp_business_messaging` permission and generate a permanent access token.
4. In **WhatsApp Manager → Message Templates**, create and submit a template named `nexora_spin_reward` (Language: `en`, Category: `Utility` or `Marketing`) with body variables in this exact order:
   ```text
   Hello {{1}}! ☕

   Welcome to NEXORA CAFE!

   Congratulations! You have won {{2}}% OFF on your next cafe visit.

   Your Exclusive Coupon Code: {{3}}

   Show this coupon at NEXORA CAFE to redeem your reward.

   Hurry! Your coupon is valid until {{4}}.

   Thank you for choosing NEXORA CAFE. We look forward to serving you!

   Enjoy your coffee! ❤️
   ```
5. Set in `server/.env`:
   ```env
   WHATSAPP_ENABLED=true
   WHATSAPP_API_VERSION=v21.0
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
   WHATSAPP_BUSINESS_ACCOUNT_ID=your_waba_id
   WHATSAPP_ACCESS_TOKEN=your_permanent_system_user_token
   WHATSAPP_TEMPLATE_NAME=nexora_spin_reward
   WHATSAPP_TEMPLATE_LANGUAGE=en
   WHATSAPP_WEBHOOK_VERIFY_TOKEN=your_custom_verify_token
   ```
6. *(Optional — Delivery Receipts)*: Point Meta's Webhook Callback URL to:
   `https://your-domain.com/api/webhooks/whatsapp`
   with the same verify token and subscribe to `messages` to track `SENT` → `DELIVERED` → `READ` status automatically in MongoDB & Google Sheets.

---

## Deployment Instructions

### Option A: Single-Service Node.js Hosting (Render / Railway / Fly.io / VPS)
1. Build the React frontend:
   ```bash
   npm run install:all && npm run build
   ```
2. Express automatically serves `client/dist` alongside `/api/*`!
3. Set all production env vars (`NODE_ENV=production`, `COOKIE_SECURE=true`, `MONGODB_URI`, `PUBLIC_APP_URL=https://your-domain.com`, `CLIENT_URL=https://your-domain.com`, secrets, Google Sheets, WhatsApp).
4. Start with:
   ```bash
   npm start
   ```

### Option B: Split Hosting (Vercel Frontend + Render/Railway Backend)
- **Frontend (Vercel)**: Root directory `client`, build command `npm run build`, output `dist`, env `VITE_API_BASE_URL=https://api.your-domain.com`, `VITE_PUBLIC_APP_URL=https://your-domain.com`. Add SPA rewrite (`/(.*) -> /index.html`).
- **Backend (Render/Railway)**: Root directory `server`, start command `npm start`, `CLIENT_URL=https://your-domain.com`, `COOKIE_SECURE=true`.

### Generating Your Cafe QR Code
1. Sign in to `/admin`.
2. Click **Table QR** in the header.
3. Verify the URL points to `https://your-deployed-domain.com/register`.
4. Download the PNG or click **Print Card** for your table tents & counter displays.

---

## Default Reward Probabilities

| Discount | Probability |
|----------|-------------|
| 0% OFF   | 10%         |
| 2% OFF   | 20%         |
| 3% OFF   | 25%         |
| 5% OFF   | 25%         |
| 7% OFF   | 15%         |
| 10% OFF  | 5%          |

Admins can adjust these anytime inside **Admin Dashboard → Campaign Settings** (must total 100%, max discount hard-locked at 10%).
