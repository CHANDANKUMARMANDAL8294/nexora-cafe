import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      default: null, // null ONLY for platform super_admin
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    mobile: { type: String, default: '', trim: true, maxlength: 20 },
    passwordHash: { type: String, default: null, select: false },
    role: {
      type: String,
      enum: ['super_admin', 'owner', 'manager', 'staff'],
      required: true,
      index: true,
    },
    permissions: {
      type: [String],
      default: [],
    },
    isActive: { type: Boolean, default: true },
    emailVerified: { type: Boolean, default: false },
    accountStatus: {
      type: String,
      enum: ['PENDING_SETUP', 'ACTIVE', 'SUSPENDED'],
      default: 'PENDING_SETUP',
    },
    // Single-use SHA-256 hashed tokens (NEVER store plaintext!)
    inviteTokenHash: { type: String, default: null, select: false },
    inviteExpiresAt: { type: Date, default: null, select: false },
    resetTokenHash: { type: String, default: null, select: false },
    resetExpiresAt: { type: Date, default: null, select: false },
    verifyTokenHash: { type: String, default: null, select: false },
    verifyExpiresAt: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ tenantId: 1, role: 1 });

userSchema.methods.comparePassword = async function comparePassword(plain) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.statics.hashPassword = async function hashPassword(plain) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plain, salt);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
