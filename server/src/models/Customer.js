import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 1000 },
});

export const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

export async function getNextCustomerId() {
  const updated = await Counter.findByIdAndUpdate(
    'customerId',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `NX-${updated.seq}`;
}

const customerSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      default: null,
      index: true,
    },
    customerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    mobileNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      match: /^[6-9]\d{9}$/,
    },
    dateOfBirth: {
      type: Date,
      required: true,
    },
    whatsappConsent: {
      type: Boolean,
      required: true,
      default: false,
    },
    consentTimestamp: {
      type: Date,
      default: null,
    },
    // Spin & Win state — strictly server-controlled
    hasSpun: {
      type: Boolean,
      default: false,
      index: true,
    },
    spunAt: {
      type: Date,
      default: null,
    },
    winningDiscount: {
      type: Number,
      default: null,
      min: 0,
      max: 10, // Hard schema ceiling: NEVER exceed 10%
      validate: {
        validator: (v) => v === null || [0, 2, 3, 5, 7, 10].includes(v),
        message: 'Winning discount must be one of 0, 2, 3, 5, 7, 10',
      },
    },
    couponCode: {
      type: String,
      default: null,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    couponStatus: {
      type: String,
      enum: ['PENDING_SPIN', 'ACTIVE', 'REDEEMED', 'EXPIRED', 'NO_DISCOUNT', 'CANCELLED'],
      default: 'PENDING_SPIN',
      index: true,
    },
    couponExpiry: {
      type: Date,
      default: null,
    },
    minPurchaseSnapshot: {
      type: Number,
      default: 0,
    },
    redemptionRulesSnapshot: {
      type: String,
      default: '',
    },
    redeemedAt: {
      type: Date,
      default: null,
    },
    redeemedBy: {
      type: String,
      default: null,
    },
    redeemedBillAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    redeemedDiscountAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    redeemedFinalAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    // Google Sheets integration tracking
    sheetsRowNumber: {
      type: Number,
      default: null,
    },
    sheetsSyncStatus: {
      type: String,
      enum: ['PENDING', 'SYNCED', 'FAILED', 'NOT_CONFIGURED'],
      default: 'PENDING',
      index: true,
    },
    sheetsSyncAttempts: {
      type: Number,
      default: 0,
    },
    sheetsLastSyncedAt: {
      type: Date,
      default: null,
    },
    sheetsLastError: {
      type: String,
      default: null,
    },
    // WhatsApp Cloud API delivery tracking
    whatsappStatus: {
      type: String,
      enum: ['NOT_APPLICABLE', 'NO_CONSENT', 'PENDING', 'NOT_CONFIGURED', 'SENT', 'DELIVERED', 'READ', 'FAILED'],
      default: 'NOT_APPLICABLE',
      index: true,
    },
    whatsappMessageId: {
      type: String,
      default: null,
    },
    whatsappLastSentAt: {
      type: Date,
      default: null,
    },
    whatsappLastError: {
      type: String,
      default: null,
    },
    // Metadata for basic abuse monitoring (hashed or truncated IP)
    registrationIpHash: {
      type: String,
      default: null,
    },
    userAgent: {
      type: String,
      default: '',
      maxlength: 250,
    },
  },
  {
    timestamps: true,
  }
);

customerSchema.index({ createdAt: -1 });
customerSchema.index({ winningDiscount: 1, createdAt: -1 });

export const Customer = mongoose.models.Customer || mongoose.model('Customer', customerSchema);
