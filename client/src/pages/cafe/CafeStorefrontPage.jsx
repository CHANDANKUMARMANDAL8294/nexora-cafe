import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, Clock, MapPin, Phone, Gift, UtensilsCrossed, ShoppingBag, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { saasApi } from '../../lib/saasApi';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export function CafeStorefrontPage({ defaultTab = 'home' }) {
  const { slug } = useParams();
  const [cafe, setCafe] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activeCat, setActiveCat] = useState('ALL');
  const [foodType, setFoodType] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      saasApi.getCafeStorefront(slug),
      saasApi.getCafeMenu(slug),
    ])
      .then(([sf, menu]) => {
        setCafe(sf.cafe);
        setCampaign(sf.campaign);
        setCategories(menu.categories || []);
        setProducts(menu.products || []);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <LoadingSpinner fullScreen label="Loading cafe experience..." />;
  if (!cafe) return <div className="min-h-screen flex items-center justify-center bg-cream-100 text-espresso-900 font-serif text-2xl">Cafe not found</div>;

  const filtered = products.filter((p) => {
    if (activeCat !== 'ALL' && String(p.categoryId) !== String(activeCat)) return false;
    if (foodType !== 'ALL' && p.foodType !== foodType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q);
    }
    return true;
  });

  const addToCart = (prod, variant = null) => {
    setCart((prev) => [
      ...prev,
      { name: variant ? `${prod.name} (${variant.name})` : prod.name, price: variant ? variant.price : prod.price },
    ]);
    toast.success(`Added ${prod.name}`);
  };

  const cartTotal = cart.reduce((s, i) => s + i.price, 0);

  return (
    <div className="min-h-screen bg-cream-100 text-espresso-900 pb-20">
      {/* Branded Hero Header */}
      <div className="relative h-64 sm:h-80 bg-espresso-950 overflow-hidden">
        <img src={cafe.coverImageUrl || '/images/hero-cafe.jpg'} alt={cafe.name} className="w-full h-full object-cover opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso-950 via-espresso-950/50 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 max-w-5xl mx-auto px-4 sm:px-6 pb-6 text-cream-50">
          <p className="text-[10px] uppercase tracking-[0.26em] text-gold-300 font-semibold">{cafe.cafeId}</p>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold">{cafe.name}</h1>
          <p className="text-sm text-cream-200/90 mt-1">{cafe.tagline}</p>
          <div className="flex flex-wrap gap-3 mt-3 text-xs text-cream-300">
            {cafe.openingHours && <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-gold-300" /> {cafe.openingHours}</span>}
            {cafe.address && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gold-300" /> {cafe.address}</span>}
            {cafe.contactNumber && <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-gold-300" /> {cafe.contactNumber}</span>}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap gap-2.5">
        <Link to={`/cafe/${slug}/menu`} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">
          <UtensilsCrossed className="w-3.5 h-3.5 text-gold-300" /> Digital Menu ({products.length})
        </Link>
        {campaign?.enabled && (
          <Link to={slug === 'nexora-cafe' ? '/register' : `/cafe/${slug}/spin`} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-gold-500 to-caramel-400 text-espresso-950 text-xs font-bold">
            <Gift className="w-3.5 h-3.5" /> Spin & Win up to {campaign.maxDiscount}% OFF
          </Link>
        )}
      </div>

      {defaultTab === 'home' && cafe.aboutUs && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 mb-6">
          <div className="bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
            <h2 className="font-serif text-xl font-semibold mb-1.5">About {cafe.name}</h2>
            <p className="text-sm text-espresso-700 leading-relaxed">{cafe.aboutUs}</p>
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
        <div className="flex flex-wrap gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-caramel-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input placeholder="Search coffee, pizza, snacks..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-cream-300 text-sm" />
          </div>
          <select value={foodType} onChange={(e) => setFoodType(e.target.value)} className="px-4 py-2.5 rounded-full bg-white border border-cream-300 text-xs font-semibold">
            <option value="ALL">All Types</option>
            <option value="veg">Veg</option>
            <option value="vegan">Vegan</option>
            <option value="egg">Egg</option>
            <option value="non_veg">Non-Veg</option>
          </select>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button onClick={() => setActiveCat('ALL')} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${activeCat === 'ALL' ? 'bg-espresso-900 text-gold-200 border-espresso-900' : 'bg-white border-cream-300 text-espresso-700'}`}>
            All
          </button>
          {categories.map((c) => (
            <button key={c._id} onClick={() => setActiveCat(c._id)} className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border ${activeCat === c._id ? 'bg-espresso-900 text-gold-200 border-espresso-900' : 'bg-white border-cream-300 text-espresso-700'}`}>
              {c.name}
            </button>
          ))}
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div key={p._id} className="bg-cream-50 border border-cream-300 rounded-3xl overflow-hidden shadow-soft flex flex-col justify-between">
              {p.imageUrl && (
                <div className="aspect-[16/10] bg-cream-200 overflow-hidden">
                  <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                </div>
              )}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold leading-snug">
                      <span className={`inline-block w-2.5 h-2.5 rounded-full mr-1.5 ${p.foodType === 'non_veg' ? 'bg-rose-600' : p.foodType === 'egg' ? 'bg-amber-500' : 'bg-emerald-600'}`} />
                      {p.name}
                    </h3>
                    <span className="font-serif text-lg font-bold shrink-0">₹{p.price}</span>
                  </div>
                  {p.isBestseller && <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-caramel-700 mt-0.5"><Sparkles className="w-3 h-3" /> Bestseller</span>}
                  <p className="text-xs text-espresso-600 mt-1.5 leading-relaxed">{p.description}</p>
                  {p.variants?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {p.variants.map((v, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => cafe.onlineOrderingEnabled && p.isAvailable && addToCart(p, v)}
                          className="px-2.5 py-1 rounded-full bg-cream-200/80 border border-cream-300 text-[11px] font-medium"
                        >
                          {v.name} · ₹{v.price}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-cream-200">
                  <span className={`text-[11px] font-semibold ${p.isAvailable ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {p.isAvailable ? 'Available' : 'Out of Stock'}
                  </span>
                  {cafe.onlineOrderingEnabled && p.isAvailable && (
                    <button onClick={() => addToCart(p)} className="px-3 py-1 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">
                      + Add
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Optional Order Bar */}
      {cafe.onlineOrderingEnabled && cart.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 max-w-lg mx-auto bg-espresso-950 text-cream-50 rounded-full px-5 py-3 shadow-luxe flex items-center justify-between z-40">
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <ShoppingBag className="w-4 h-4 text-gold-300" /> {cart.length} item(s) · ₹{cartTotal}
          </span>
          <a
            href={`https://wa.me/${(cafe.whatsappNumber || '').replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${cafe.name}! I'd like to order:\n${cart.map((i) => `• ${i.name} - ₹${i.price}`).join('\n')}\nTotal: ₹${cartTotal}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-1.5 rounded-full bg-gold-500 text-espresso-950 text-xs font-bold"
          >
            Send Order
          </a>
        </div>
      )}
    </div>
  );
}
