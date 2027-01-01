import mongoose from 'mongoose';

// Collection 8: MenuCategories
const menuCategorySchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, default: '', maxlength: 240 },
    icon: { type: String, default: 'utensils' },
    imageUrl: { type: String, default: '' },
    sortOrder: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
menuCategorySchema.index({ tenantId: 1, slug: 1 }, { unique: true });
export const MenuCategory =
  mongoose.models.MenuCategory || mongoose.model('MenuCategory', menuCategorySchema);

// Collection 10: ProductVariants
const productVariantSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 50 }, // e.g., Small, Medium, Large
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: null, min: 0 },
    isDefault: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);
export const ProductVariant =
  mongoose.models.ProductVariant || mongoose.model('ProductVariant', productVariantSchema);

// Collection 11: Addons
const addonSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    price: { type: Number, required: true, min: 0 },
    foodType: { type: String, enum: ['veg', 'non_veg', 'vegan', 'egg'], default: 'veg' },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const Addon = mongoose.models.Addon || mongoose.model('Addon', addonSchema);

// Collection 9: Products
const embeddedVariantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: null },
  },
  { _id: true }
);

const embeddedAddonSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuCategory', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', maxlength: 500 },
    imageUrl: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, default: null, min: 0 },
    foodType: { type: String, enum: ['veg', 'non_veg', 'vegan', 'egg'], default: 'veg', index: true },
    sizes: { type: [String], default: [] },
    variants: { type: [embeddedVariantSchema], default: [] },
    addons: { type: [embeddedAddonSchema], default: [] },
    preparationTime: { type: Number, default: 10, min: 0, max: 180 }, // minutes
    isAvailable: { type: Boolean, default: true, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false },
    isBestseller: { type: Boolean, default: false },
    isSpecialOffer: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);
productSchema.index({ tenantId: 1, name: 'text', description: 'text' });
export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
