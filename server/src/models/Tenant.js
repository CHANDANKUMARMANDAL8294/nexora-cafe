import mongoose from 'mongoose';

const tenantSchema = new mongoose.Schema(
  {
    cafeId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
      match: /^[a-z0-9-]+$/,
    },
    customDomain: {
      type: String,
      default: undefined,
      lowercase: true,
      trim: true,
    },
    ownerName: { type: String, required: true, trim: true, maxlength: 100 },
    ownerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    ownerMobile: { type: String, required: true, trim: true, maxlength: 20 },
    address: { type: String, default: '', maxlength: 300 },
    city: { type: String, default: '', maxlength: 80 },
    state: { type: String, default: '', maxlength: 80 },
    pinCode: { type: String, default: '', maxlength: 12 },
    status: {
      type: String,
      enum: ['TRIAL', 'ACTIVE', 'PENDING_ACTIVATION', 'PAST_DUE', 'GRACE_PERIOD', 'EXPIRED', 'SUSPENDED', 'CANCELLED'],
      default: 'PENDING_ACTIVATION',
      index: true,
    },
    currentPlanSlug: {
      type: String,
      enum: ['starter', 'professional', 'premium'],
      default: 'starter',
      index: true,
    },
    trialEndsAt: { type: Date, default: null },
    subscriptionEndsAt: { type: Date, default: null },
    gracePeriodDays: { type: Number, default: 7, min: 0, max: 60 },
    isComplimentary: { type: Boolean, default: false },
    qrVersion: { type: Number, default: 1 },
    notes: { type: String, default: '', maxlength: 1000 },
  },
  { timestamps: true }
);

tenantSchema.index(
  { customDomain: 1 },
  { unique: true, partialFilterExpression: { customDomain: { $type: 'string' } } }
);

export const Tenant = mongoose.models.Tenant || mongoose.model('Tenant', tenantSchema);
