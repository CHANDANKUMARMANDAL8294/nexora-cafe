import mongoose from 'mongoose';

// Collection 13: Coupons
const couponSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', default: null },
    code: { type: String, required: true, uppercase: true, trim: true },
    discountPercent: { type: Number, required: true, min: 0, max: 25 },
    minPurchaseAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['ACTIVE', 'REDEEMED', 'EXPIRED', 'NO_DISCOUNT', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    expiresAt: { type: Date, required: true },
    redeemedAt: { type: Date, default: null },
    redeemedBy: { type: String, default: null },
    billAmount: { type: Number, default: null },
    discountAmount: { type: Number, default: null },
    finalAmount: { type: Number, default: null },
  },
  { timestamps: true }
);
couponSchema.index({ tenantId: 1, code: 1 }, { unique: true });
export const Coupon = mongoose.models.Coupon || mongoose.model('Coupon', couponSchema);

// Collection 14: Campaigns
const campaignSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 400 },
    isEnabled: { type: Boolean, default: true },
    maxDiscount: { type: Number, default: 10, min: 0, max: 100 },
    couponExpiryDays: { type: Number, default: 14, min: 1, max: 365 },
    minPurchaseAmount: { type: Number, default: 299, min: 0 },
    oneSpinPerCustomer: { type: Boolean, default: true },
    redemptionRules: {
      type: String,
      default: 'Valid once per registered customer on dine-in & takeaway orders before expiry.',
    },
    wheelColors: {
      primary: { type: String, default: '#2D1D14' },
      accent: { type: String, default: '#C9A227' },
    },
    probabilities: [
      {
        discount: { type: Number, required: true, min: 0 },
        label: { type: String, required: true },
        probability: { type: Number, required: true, min: 0, max: 100 },
      },
    ],
  },
  { timestamps: true }
);
campaignSchema.index({ tenantId: 1, slug: 1 }, { unique: true });
export const Campaign = mongoose.models.Campaign || mongoose.model('Campaign', campaignSchema);

// Collection 15: SpinResults
const spinResultSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', default: null },
    discountPercent: { type: Number, required: true, min: 0 },
    couponCode: { type: String, default: null },
    ipHash: { type: String, default: null },
  },
  { timestamps: true }
);
export const SpinResult = mongoose.models.SpinResult || mongoose.model('SpinResult', spinResultSchema);

// Collection 16: WhatsAppIntegrations (encrypted credentials per tenant)
const whatsAppIntegrationSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true, index: true },
    enabled: { type: Boolean, default: false },
    provider: { type: String, enum: ['meta', 'twilio', 'aisensy', 'interakt'], default: 'meta' },
    phoneNumberId: { type: String, default: '' },
    businessAccountId: { type: String, default: '' },
    accessTokenEncrypted: { type: String, default: '', select: false },
    templateName: { type: String, default: 'nexora_spin_reward' },
    templateLanguage: { type: String, default: 'en' },
    twilioAccountSid: { type: String, default: '' },
    twilioAuthTokenEncrypted: { type: String, default: '', select: false },
    twilioFromNumber: { type: String, default: '' },
    twilioContentSid: { type: String, default: '' },
    apiKeyEncrypted: { type: String, default: '', select: false },
    campaignName: { type: String, default: '' },
    cafeWhatsAppNumber: { type: String, default: '' },
    lastVerifiedAt: { type: Date, default: null },
    lastStatus: { type: String, enum: ['CONNECTED', 'NOT_CONFIGURED', 'ERROR'], default: 'NOT_CONFIGURED' },
    lastError: { type: String, default: null },
  },
  { timestamps: true }
);
export const WhatsAppIntegration =
  mongoose.models.WhatsAppIntegration ||
  mongoose.model('WhatsAppIntegration', whatsAppIntegrationSchema);

// Collection 17: GoogleIntegrations (encrypted OAuth tokens per tenant)
const googleIntegrationSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true, index: true },
    connected: { type: Boolean, default: false },
    googleEmail: { type: String, default: '' },
    spreadsheetId: { type: String, default: '' },
    spreadsheetTitle: { type: String, default: '' },
    sheetName: { type: String, default: 'Customers' },
    accessTokenEncrypted: { type: String, default: '', select: false },
    refreshTokenEncrypted: { type: String, default: '', select: false },
    tokenExpiry: { type: Date, default: null },
    lastSyncedAt: { type: Date, default: null },
    lastStatus: { type: String, enum: ['CONNECTED', 'DISCONNECTED', 'ERROR'], default: 'DISCONNECTED' },
    lastError: { type: String, default: null },
  },
  { timestamps: true }
);
export const GoogleIntegration =
  mongoose.models.GoogleIntegration ||
  mongoose.model('GoogleIntegration', googleIntegrationSchema);

// Collection 18: EmailLogs
const emailLogSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', default: null, index: true },
    recipientEmail: { type: String, required: true, lowercase: true, trim: true },
    type: {
      type: String,
      enum: [
        'CAFE_WELCOME',
        'OWNER_INVITE',
        'PASSWORD_SETUP',
        'PASSWORD_RESET',
        'EMAIL_VERIFY',
        'SUBSCRIPTION_ACTIVATED',
        'PAYMENT_CONFIRMATION',
        'PAYMENT_FAILED',
        'EXPIRY_REMINDER',
        'SUBSCRIPTION_EXPIRED',
        'SUBSCRIPTION_RENEWED',
        'ACCOUNT_SUSPENDED',
        'ACCOUNT_REACTIVATED',
      ],
      required: true,
    },
    subject: { type: String, required: true },
    provider: { type: String, default: 'resend' },
    providerMessageId: { type: String, default: null },
    status: { type: String, enum: ['SENT', 'FAILED', 'NOT_CONFIGURED'], required: true, index: true },
    error: { type: String, default: null },
  },
  { timestamps: true }
);
export const EmailLog = mongoose.models.EmailLog || mongoose.model('EmailLog', emailLogSchema);

// Collection 19: AuditLogs
const auditLogSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', default: null, index: true },
    actorUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    actorEmail: { type: String, default: 'system' },
    actorRole: { type: String, default: 'system' },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, default: '' },
    resourceId: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: '' },
  },
  { timestamps: true }
);
export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);

// Collection 20: Notifications
const notificationSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', default: null, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    severity: { type: String, enum: ['info', 'success', 'warning', 'error'], default: 'info' },
    isRead: { type: Boolean, default: false },
    link: { type: String, default: '' },
  },
  { timestamps: true }
);
export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);

// Collection 21: CafeSettings
const cafeSettingsSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, unique: true, index: true },
    cafeName: { type: String, default: 'NEXORA Cafe', maxlength: 120 },
    tagline: { type: String, default: 'Your Coffee, Your Luck, Your Reward!', maxlength: 160 },
    aboutUs: { type: String, default: '', maxlength: 1500 },
    description: { type: String, default: '', maxlength: 500 },
    logoUrl: { type: String, default: '' },
    coverImageUrl: { type: String, default: '/images/hero-cafe.jpg' },
    contactNumber: { type: String, default: '' },
    whatsappNumber: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    googleMapsUrl: { type: String, default: '' },
    openingHours: { type: String, default: '9:00 AM – 11:00 PM (Daily)' },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      youtube: { type: String, default: '' },
      website: { type: String, default: '' },
    },
    brandColors: {
      primary: { type: String, default: '#1E130D' },
      secondary: { type: String, default: '#C68B59' },
      accent: { type: String, default: '#C9A227' },
      background: { type: String, default: '#FAF5ED' },
    },
    themeTemplate: {
      type: String,
      enum: ['espresso-luxe', 'minimal-cream', 'modern-noir', 'caramel-warm'],
      default: 'espresso-luxe',
    },
    menuLayout: { type: String, enum: ['grid', 'list', 'magazine'], default: 'grid' },
    onlineOrderingEnabled: { type: Boolean, default: false },
    footerText: { type: String, default: 'Crafted with passion. Served with warmth.' },
    gstNumber: { type: String, default: '' },
    tables: {
      type: [
        {
          tableNumber: { type: String, required: true },
          label: { type: String, default: '' },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);
export const CafeSettings =
  mongoose.models.CafeSettings || mongoose.model('CafeSettings', cafeSettingsSchema);
