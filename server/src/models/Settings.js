import mongoose from 'mongoose';

export const ALLOWED_DISCOUNTS = [0, 2, 3, 5, 7, 10];
export const MAX_ALLOWED_DISCOUNT = 10;

export const DEFAULT_PROBABILITIES = [
  { discount: 0, label: '0% OFF', probability: 10 },
  { discount: 2, label: '2% OFF', probability: 20 },
  { discount: 3, label: '3% OFF', probability: 25 },
  { discount: 5, label: '5% OFF', probability: 25 },
  { discount: 7, label: '7% OFF', probability: 15 },
  { discount: 10, label: '10% OFF', probability: 5 },
];

const probabilityItemSchema = new mongoose.Schema(
  {
    discount: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_ALLOWED_DISCOUNT,
      validate: {
        validator: (v) => ALLOWED_DISCOUNTS.includes(v),
        message: 'Discount segment must be one of 0, 2, 3, 5, 7, 10',
      },
    },
    label: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    probability: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
  },
  { _id: false }
);

const settingsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'campaign',
    },
    campaignEnabled: {
      type: Boolean,
      default: true,
    },
    campaignTitle: {
      type: String,
      default: 'Spin & Win Your Coffee Reward',
      maxlength: 100,
    },
    probabilities: {
      type: [probabilityItemSchema],
      default: () => DEFAULT_PROBABILITIES,
    },
    couponExpiryDays: {
      type: Number,
      default: 14,
      min: 1,
      max: 365,
    },
    minPurchaseAmount: {
      type: Number,
      default: 299,
      min: 0,
      max: 50000,
    },
    redemptionRules: {
      type: String,
      default:
        'Valid on dine-in & takeaway orders at NEXORA CAFE. Cannot be combined with other offers. One coupon per customer, redeemable once before expiry. Maximum discount capped at 10%.',
      maxlength: 1000,
    },
    updatedBy: {
      type: String,
      default: 'system',
    },
  },
  { timestamps: true }
);

export const Settings = mongoose.models.Settings || mongoose.model('Settings', settingsSchema);

export async function getCampaignSettings() {
  let doc = await Settings.findById('campaign');
  if (!doc) {
    doc = await Settings.create({ _id: 'campaign' });
  }
  return doc;
}
