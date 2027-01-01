import mongoose from 'mongoose';

// Role definitions (Collection 3: Roles)
const roleSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      enum: ['super_admin', 'owner', 'manager', 'staff'],
    },
    label: { type: String, required: true },
    description: { type: String, default: '' },
    defaultPermissions: { type: [String], default: [] },
  },
  { timestamps: true }
);
export const Role = mongoose.models.Role || mongoose.model('Role', roleSchema);

// Subscription Plans (Collection 4: SubscriptionPlans)
const subscriptionPlanSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      enum: ['starter', 'professional', 'premium'],
    },
    name: { type: String, required: true, trim: true },
    tagline: { type: String, default: '' },
    pricing: {
      monthly: { type: Number, required: true, min: 0 },
      quarterly: { type: Number, required: true, min: 0 },
      half_yearly: { type: Number, required: true, min: 0 },
      yearly: { type: Number, required: true, min: 0 },
    },
    currency: { type: String, default: 'INR' },
    gstRate: { type: Number, default: 18, min: 0, max: 28 },
    trialDays: { type: Number, default: 14, min: 0, max: 90 },
    features: { type: [String], default: [] },
    limits: {
      maxProducts: { type: Number, default: 200 },
      maxStaff: { type: Number, default: 5 },
      spinAndWin: { type: Boolean, default: false },
      googleSheets: { type: Boolean, default: false },
      whatsapp: { type: Boolean, default: false },
      customDomain: { type: Boolean, default: false },
      advancedBranding: { type: Boolean, default: false },
      advancedAnalytics: { type: Boolean, default: false },
      prioritySupport: { type: Boolean, default: false },
    },
    isPopular: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);
export const SubscriptionPlan =
  mongoose.models.SubscriptionPlan || mongoose.model('SubscriptionPlan', subscriptionPlanSchema);

// Subscriptions (Collection 5: Subscriptions)
const subscriptionSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    planSlug: { type: String, required: true, enum: ['starter', 'professional', 'premium'] },
    billingCycle: {
      type: String,
      enum: ['monthly', 'quarterly', 'half_yearly', 'yearly', 'trial', 'complimentary'],
      default: 'trial',
    },
    status: {
      type: String,
      enum: ['TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD', 'EXPIRED', 'CANCELLED', 'SUSPENDED'],
      default: 'TRIAL',
      index: true,
    },
    amount: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    startsAt: { type: Date, default: Date.now },
    endsAt: { type: Date, required: true, index: true },
    graceEndsAt: { type: Date, default: null },
    autoRenew: { type: Boolean, default: true },
    cancelledAt: { type: Date, default: null },
    razorpaySubscriptionId: { type: String, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);
export const Subscription =
  mongoose.models.Subscription || mongoose.model('Subscription', subscriptionSchema);

// Payments (Collection 6: Payments)
const paymentSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },
    planSlug: { type: String, required: true },
    billingCycle: { type: String, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    gstAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    provider: { type: String, enum: ['razorpay', 'manual', 'complimentary'], default: 'razorpay' },
    razorpayOrderId: { type: String, default: null, index: true },
    razorpayPaymentId: { type: String, default: undefined },
    razorpaySignature: { type: String, default: null },
    status: {
      type: String,
      enum: ['CREATED', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'],
      default: 'CREATED',
      index: true,
    },
    failureReason: { type: String, default: null },
    refundStatus: { type: String, default: null },
    paidAt: { type: Date, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
paymentSchema.index(
  { razorpayPaymentId: 1 },
  { unique: true, partialFilterExpression: { razorpayPaymentId: { $type: 'string' } } }
);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);

// Invoices (Collection 7: Invoices)
const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true },
    cafeName: { type: String, required: true },
    ownerEmail: { type: String, required: true },
    gstNumber: { type: String, default: '' },
    billingAddress: { type: String, default: '' },
    planName: { type: String, required: true },
    billingCycle: { type: String, required: true },
    subtotal: { type: Number, required: true },
    gstRate: { type: Number, default: 18 },
    gstAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['PAID', 'VOID', 'REFUNDED'], default: 'PAID' },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
export const Invoice = mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema);
