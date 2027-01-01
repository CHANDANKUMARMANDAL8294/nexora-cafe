import { MenuCategory, Product } from '../models/menu.js';

export const DEFAULT_CATEGORIES = [
  'Coffee', 'Tea', 'Hot Beverages', 'Cold Beverages', 'Cold Coffee',
  'Milkshakes', 'Smoothies', 'Fresh Juices', 'Mocktails', 'Pizza',
  'Burgers', 'Sandwiches', 'Pasta', 'Noodles', 'Momos',
  'French Fries', 'Garlic Bread', 'Snacks', 'Starters', 'Main Course',
  'Indian Food', 'Chinese Food', 'Italian Food', 'Desserts', 'Cakes',
  'Pastries', 'Bakery', 'Ice Cream', 'Combos', 'Special Offers',
];

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const COFFEE_VARIANTS = [
  { name: 'Small', price: 99 },
  { name: 'Medium', price: 129 },
  { name: 'Large', price: 159 },
];

const PIZZA_VARIANTS = [
  { name: 'Regular', price: 199 },
  { name: 'Medium', price: 329 },
  { name: 'Large', price: 449 },
];

const STANDARD_ADDONS = [
  { name: 'Extra Cheese', price: 35 },
  { name: 'Extra Sauce', price: 20 },
  { name: 'Extra Toppings', price: 40 },
];

const COFFEE_ADDONS = [
  { name: 'Extra Espresso Shot', price: 40 },
  { name: 'Oat Milk Upgrade', price: 45 },
  { name: 'Vanilla Syrup', price: 30 },
];

const SAMPLE_PRODUCTS = [
  // Coffee
  { cat: 'Coffee', name: 'Espresso', price: 99, desc: 'Rich single-origin dark roast espresso shot.', img: '/images/hero-cafe.jpg', food: 'vegan', best: true, variants: [{ name: 'Single', price: 99 }, { name: 'Double', price: 149 }], addons: COFFEE_ADDONS },
  { cat: 'Coffee', name: 'Americano', price: 119, desc: 'Smooth espresso topped with hot filtered water.', img: '/images/hero-cafe.jpg', food: 'vegan', variants: COFFEE_VARIANTS, addons: COFFEE_ADDONS },
  { cat: 'Coffee', name: 'Cappuccino', price: 129, desc: 'Velvety espresso crowned with silky microfoam.', img: '/images/cafe-experience.jpg', food: 'veg', best: true, feat: true, variants: COFFEE_VARIANTS, addons: COFFEE_ADDONS },
  { cat: 'Coffee', name: 'Cafe Latte', price: 139, desc: 'Creamy steamed milk poured over fresh espresso.', img: '/images/hero-cafe.jpg', food: 'veg', feat: true, variants: COFFEE_VARIANTS, addons: COFFEE_ADDONS },
  { cat: 'Coffee', name: 'Mocha', price: 159, desc: 'Decadent Belgian chocolate blended with espresso.', img: '/images/hero-cafe.jpg', food: 'veg', variants: COFFEE_VARIANTS, addons: COFFEE_ADDONS },
  { cat: 'Cold Coffee', name: 'Cold Coffee', price: 149, desc: 'Chilled creamy coffee whisked to frothy perfection.', img: '/images/mobile-hero.jpg', food: 'veg', best: true, variants: COFFEE_VARIANTS, addons: COFFEE_ADDONS },
  { cat: 'Cold Coffee', name: 'Frappe', price: 169, desc: 'Iced caramel coffee frappe topped with whipped cream.', img: '/images/mobile-hero.jpg', food: 'veg', feat: true, variants: COFFEE_VARIANTS, addons: COFFEE_ADDONS },
  // Tea
  { cat: 'Tea', name: 'Masala Chai', price: 59, desc: 'Classic Indian spiced milk tea brewed fresh.', food: 'veg', best: true },
  { cat: 'Tea', name: 'Green Tea', price: 79, desc: 'Antioxidant-rich whole-leaf green tea.', food: 'vegan' },
  { cat: 'Tea', name: 'Lemon Tea', price: 69, desc: 'Zesty refreshing black tea with fresh lemon.', food: 'vegan' },
  { cat: 'Tea', name: 'Iced Tea', price: 99, desc: 'Chilled peach & lemon brewed iced tea.', food: 'vegan' },
  { cat: 'Tea', name: 'Ginger Tea', price: 65, desc: 'Warm comforting ginger-infused chai.', food: 'veg' },
  // Burgers & Fries
  { cat: 'Burgers', name: 'Veg Burger', price: 119, desc: 'Crispy herb patty with lettuce and signature mayo.', food: 'veg', addons: STANDARD_ADDONS },
  { cat: 'Burgers', name: 'Cheese Burger', price: 139, desc: 'Double cheddar slice over juicy grilled patty.', food: 'veg', best: true, addons: STANDARD_ADDONS },
  { cat: 'Burgers', name: 'Paneer Burger', price: 159, desc: 'Spiced cottage cheese steak with tangy slaw.', food: 'veg', feat: true, addons: STANDARD_ADDONS },
  { cat: 'French Fries', name: 'French Fries', price: 99, desc: 'Golden crispy salted potato fries.', food: 'vegan', addons: STANDARD_ADDONS },
  { cat: 'French Fries', name: 'Peri Peri Fries', price: 119, desc: 'Crispy fries tossed in fiery peri-peri seasoning.', food: 'vegan', best: true, addons: STANDARD_ADDONS },
  { cat: 'Snacks', name: 'Veg Nuggets', price: 109, desc: 'Crunchy golden vegetable nuggets with dip.', food: 'veg', addons: STANDARD_ADDONS },
  // Pizza
  { cat: 'Pizza', name: 'Margherita', price: 199, desc: 'Fresh mozzarella, basil, and San Marzano tomato sauce.', food: 'veg', variants: PIZZA_VARIANTS, addons: STANDARD_ADDONS },
  { cat: 'Pizza', name: 'Farmhouse', price: 249, desc: 'Loaded with capsicum, onion, tomato & mushrooms.', food: 'veg', best: true, variants: PIZZA_VARIANTS, addons: STANDARD_ADDONS },
  { cat: 'Pizza', name: 'Cheese Burst', price: 279, desc: 'Molten liquid cheese crust for ultimate indulgence.', food: 'veg', feat: true, variants: PIZZA_VARIANTS, addons: STANDARD_ADDONS },
  { cat: 'Pizza', name: 'Paneer Pizza', price: 269, desc: 'Tandoori paneer cubes with onion & peppers.', food: 'veg', variants: PIZZA_VARIANTS, addons: STANDARD_ADDONS },
  { cat: 'Pizza', name: 'Veggie Delight', price: 239, desc: 'Garden-fresh olives, sweet corn, and jalapeños.', food: 'veg', variants: PIZZA_VARIANTS, addons: STANDARD_ADDONS },
  // Sandwiches
  { cat: 'Sandwiches', name: 'Veg Sandwich', price: 99, desc: 'Fresh cucumber, tomato, and mint chutney.', food: 'veg', addons: STANDARD_ADDONS },
  { cat: 'Sandwiches', name: 'Grilled Sandwich', price: 129, desc: 'Toasted herb butter bread with spiced veggies.', food: 'veg', best: true, addons: STANDARD_ADDONS },
  { cat: 'Sandwiches', name: 'Cheese Sandwich', price: 139, desc: 'OOzy melted mozzarella & cheddar grilled crisp.', food: 'veg', addons: STANDARD_ADDONS },
  { cat: 'Sandwiches', name: 'Paneer Sandwich', price: 159, desc: 'Grilled spiced paneer filling with pepper mayo.', food: 'veg', addons: STANDARD_ADDONS },
  { cat: 'Sandwiches', name: 'Club Sandwich', price: 179, desc: 'Triple-decker cafe classic served with fries.', food: 'veg', feat: true, addons: STANDARD_ADDONS },
  // Pasta
  { cat: 'Pasta', name: 'White Sauce Pasta', price: 219, desc: 'Creamy Alfredo penne with herbs & parmesan.', food: 'veg', best: true, addons: STANDARD_ADDONS },
  { cat: 'Pasta', name: 'Red Sauce Pasta', price: 199, desc: 'Tangy Arrabbiata tomato basil pasta.', food: 'vegan', addons: STANDARD_ADDONS },
  { cat: 'Pasta', name: 'Pink Sauce Pasta', price: 229, desc: 'Rich creamy blend of tomato and Alfredo sauce.', food: 'veg', feat: true, addons: STANDARD_ADDONS },
  { cat: 'Pasta', name: 'Mac and Cheese', price: 239, desc: 'Oven-baked cheddar macaroni comfort bowl.', food: 'veg', addons: STANDARD_ADDONS },
  // Milkshakes
  { cat: 'Milkshakes', name: 'Chocolate Shake', price: 149, desc: 'Thick rich dark chocolate milkshake.', food: 'veg', best: true },
  { cat: 'Milkshakes', name: 'Oreo Shake', price: 159, desc: 'Creamy vanilla shake loaded with Oreo crunch.', food: 'veg', feat: true },
  { cat: 'Milkshakes', name: 'Strawberry Shake', price: 139, desc: 'Sweet berry milkshake with real strawberry crush.', food: 'veg' },
  { cat: 'Milkshakes', name: 'Mango Shake', price: 139, desc: 'Tropical Alphonso mango thick shake.', food: 'veg' },
  { cat: 'Milkshakes', name: 'Banana Shake', price: 129, desc: 'Wholesome chilled banana caramel shake.', food: 'veg' },
  // Desserts & Bakery
  { cat: 'Desserts', name: 'Brownie', price: 129, desc: 'Warm fudgy walnut chocolate brownie.', img: '/images/cafe-experience.jpg', food: 'egg', best: true },
  { cat: 'Cakes', name: 'Chocolate Cake', price: 159, desc: 'Layered Belgian dark chocolate truffle slice.', food: 'veg' },
  { cat: 'Cakes', name: 'Cheesecake', price: 189, desc: 'Silky New York baked cheesecake with berry coulis.', food: 'veg', feat: true },
  { cat: 'Bakery', name: 'Donuts', price: 89, desc: 'Soft glazed artisanal cafe donut.', food: 'veg' },
  { cat: 'Bakery', name: 'Croissants', price: 119, desc: 'Flaky French butter croissant baked daily.', img: '/images/cafe-experience.jpg', food: 'veg', best: true },
  { cat: 'Bakery', name: 'Cookies', price: 69, desc: 'Chewy chocolate chip sea-salt cookie.', food: 'veg' },
  { cat: 'Pastries', name: 'Pastries', price: 99, desc: 'Freshly frosted chef special pastry slice.', food: 'veg' },
  // Indian Snacks & Momos
  { cat: 'Snacks', name: 'Samosa', price: 49, desc: 'Crispy golden pastry stuffed with spiced potatoes.', food: 'vegan' },
  { cat: 'Momos', name: 'Veg Momos', price: 99, desc: 'Steamed Tibetan dumplings with fiery red chutney.', food: 'vegan', best: true },
  { cat: 'Momos', name: 'Fried Momos', price: 119, desc: 'Crisp golden-fried vegetable momos.', food: 'vegan' },
  { cat: 'Starters', name: 'Spring Rolls', price: 129, desc: 'Crunchy wok-tossed veggie spring rolls.', food: 'vegan' },
  { cat: 'Starters', name: 'Paneer Tikka', price: 219, desc: 'Char-grilled smoky cottage cheese skewers.', food: 'veg', feat: true },
  // Fresh Juices & Mocktails
  { cat: 'Fresh Juices', name: 'Orange Juice', price: 99, desc: 'Freshly squeezed sweet Valencia oranges.', food: 'vegan' },
  { cat: 'Fresh Juices', name: 'Mango Juice', price: 109, desc: 'Chilled pure mango pulp juice.', food: 'vegan' },
  { cat: 'Fresh Juices', name: 'Watermelon Juice', price: 89, desc: 'Hydrating cold-pressed watermelon juice.', food: 'vegan' },
  { cat: 'Mocktails', name: 'Lemonade', price: 79, desc: 'Classic sparkling fresh lime cooler.', food: 'vegan' },
  { cat: 'Mocktails', name: 'Mojito', price: 119, desc: 'Fresh mint, lime & crisp sparkling soda.', food: 'vegan', best: true },
];

export async function seedStarterCatalogForTenant(tenantId) {
  const existing = await MenuCategory.countDocuments({ tenantId });
  if (existing > 0) return { skipped: true, categories: existing };

  const catDocs = DEFAULT_CATEGORIES.map((name, idx) => ({
    tenantId,
    name,
    slug: slugify(name),
    description: `Explore our handcrafted ${name.toLowerCase()} selection.`,
    sortOrder: idx,
    isActive: true,
  }));

  const insertedCats = await MenuCategory.insertMany(catDocs, { ordered: false });
  const catMap = new Map(insertedCats.map((c) => [c.name, c._id]));

  const prodDocs = SAMPLE_PRODUCTS.map((p, idx) => ({
    tenantId,
    categoryId: catMap.get(p.cat) || insertedCats[0]._id,
    name: p.name,
    description: p.desc || '',
    imageUrl: p.img || '',
    price: p.price,
    originalPrice: null,
    foodType: p.food || 'veg',
    variants: p.variants || [],
    addons: p.addons || [],
    sizes: p.variants ? p.variants.map((v) => v.name) : [],
    isAvailable: true,
    isFeatured: Boolean(p.feat),
    isBestseller: Boolean(p.best),
    isSpecialOffer: false,
    sortOrder: idx,
  }));

  await Product.insertMany(prodDocs, { ordered: false });
  return { skipped: false, categories: insertedCats.length, products: prodDocs.length };
}
