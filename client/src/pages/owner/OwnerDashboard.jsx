import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  FolderKanban,
  Users,
  Gift,
  QrCode,
  Palette,
  Plug,
  UserPlus,
  CreditCard,
  LogOut,
  Plus,
  Trash2,
  Copy,
  Upload,
  Download,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../../components/NexoraLogo';
import { useSaasAuth } from '../../context/SaasAuthContext';
import { saasApi } from '../../lib/saasApi';
import { formatShortDate } from '../../lib/utils';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'menu', label: 'Menu Items', icon: UtensilsCrossed },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'campaigns', label: 'Spin & Win', icon: Gift },
  { id: 'qr', label: 'QR Codes', icon: QrCode },
  { id: 'website', label: 'Website Design', icon: Palette },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'staff', label: 'Staff', icon: UserPlus },
  { id: 'billing', label: 'Subscription', icon: CreditCard },
];

export function OwnerDashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading, logout } = useSaasAuth();
  const [tab, setTab] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [catName, setCatName] = useState('');
  const [prodFilterCat, setProdFilterCat] = useState('ALL');
  const [prodSearch, setProdSearch] = useState('');
  const [prodModal, setProdModal] = useState(null);
  const [bulkPct, setBulkPct] = useState('');

  const [customers, setCustomers] = useState([]);
  const [campaign, setCampaign] = useState(null);
  const [website, setWebsite] = useState(null);
  const [integrations, setIntegrations] = useState(null);
  const [waForm, setWaForm] = useState({ enabled: false, provider: 'meta', phoneNumberId: '', accessToken: '', templateName: 'nexora_spin_reward', twilioAccountSid: '', twilioAuthToken: '', twilioFromNumber: '', apiKey: '', campaignName: '' });
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [staff, setStaff] = useState([]);
  const [newStaff, setNewStaff] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [billing, setBilling] = useState(null);
  const [tableNo, setTableNo] = useState('1');

  useEffect(() => {
    if (!authLoading && !user) navigate('/login', { replace: true });
    if (!authLoading && user?.role === 'staff') navigate('/verify', { replace: true });
  }, [authLoading, user, navigate]);

  const load = useCallback(async () => {
    try {
      if (tab === 'overview') setOverview(await saasApi.tenantOverview());
      else if (tab === 'categories') setCategories((await saasApi.tenantCategories()).categories || []);
      else if (tab === 'menu') {
        const [cRes, pRes] = await Promise.all([
          saasApi.tenantCategories(),
          saasApi.tenantProducts({ categoryId: prodFilterCat, search: prodSearch }),
        ]);
        setCategories(cRes.categories || []);
        setProducts(pRes.products || []);
      } else if (tab === 'customers') setCustomers((await saasApi.tenantCustomers()).customers || []);
      else if (tab === 'campaigns') setCampaign((await saasApi.tenantCampaign()).campaign);
      else if (tab === 'website' || tab === 'qr') {
        const res = await saasApi.tenantWebsite();
        setWebsite(res.settings);
        setOverview((o) => o || { tenant: res.tenant });
      } else if (tab === 'integrations') {
        const res = await saasApi.tenantIntegrations();
        setIntegrations(res);
        setWaForm((f) => ({ ...f, ...res.whatsapp, accessToken: '', twilioAuthToken: '', apiKey: '' }));
        setGoogleSheetUrl(res.google?.spreadsheetId || '');
      } else if (tab === 'staff') setStaff((await saasApi.tenantStaff()).staff || []);
      else if (tab === 'billing') setBilling(await saasApi.tenantBilling());
    } catch (err) {
      toast.error(err.message);
    }
  }, [tab, prodFilterCat, prodSearch]);

  useEffect(() => {
    if (user && user.role !== 'staff') load();
  }, [user, load]);

  const handleUploadImage = async (file, onDone) => {
    try {
      const res = await saasApi.tenantUploadImage(file);
      onDone(res.imageUrl);
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (prodModal._id) await saasApi.tenantUpdateProduct(prodModal._id, prodModal);
      else await saasApi.tenantCreateProduct(prodModal);
      toast.success('Product saved!');
      setProdModal(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRazorpayCheckout = async (planSlug, billingCycle) => {
    try {
      const res = await saasApi.tenantCheckout({ planSlug, billingCycle });
      if (!window.Razorpay) {
        const s = document.createElement('script');
        s.src = 'https://checkout.razorpay.com/v1/checkout.js';
        document.body.appendChild(s);
        await new Promise((r) => (s.onload = r));
      }
      const rzp = new window.Razorpay({
        key: res.keyId,
        amount: res.order.amount,
        currency: res.order.currency,
        name: 'NEXORA SaaS',
        description: `${planSlug.toUpperCase()} (${billingCycle})`,
        order_id: res.order.id,
        handler: async (resp) => {
          await saasApi.tenantVerifyPayment(resp);
          toast.success('Subscription activated!');
          load();
        },
      });
      rzp.open();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const downloadQrSvg = (elementId, filename) => {
    const svg = document.getElementById(elementId);
    if (!svg) return;
    const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const slug = overview?.tenant?.slug || 'nexora-cafe';
  const menuUrl = `${window.location.origin}/cafe/${slug}/menu`;
  const rewardUrl = slug === 'nexora-cafe' ? `${window.location.origin}/register` : `${window.location.origin}/cafe/${slug}/spin`;
  const tableUrl = `${rewardUrl}?table=${encodeURIComponent(tableNo || '1')}`;

  if (authLoading || !user) return null;

  return (
    <div className="min-h-screen flex bg-cream-100 text-espresso-900">
      <aside className="w-60 shrink-0 bg-espresso-950 text-cream-100 hidden lg:flex flex-col border-r border-espresso-800">
        <div className="h-16 px-5 flex items-center border-b border-espresso-800">
          <Link to="/"><NexoraLogo variant="light" size="sm" showSubtitle /></Link>
        </div>
        <div className="px-4 py-3 text-[10px] uppercase tracking-[0.22em] text-gold-300 font-semibold">
          Cafe Owner Suite
        </div>
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  tab === n.id ? 'bg-gold-500/20 text-gold-200 border border-gold-300/30' : 'text-cream-300/80 hover:bg-cream-50/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {n.label}
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-espresso-800 space-y-2">
          <Link to={`/cafe/${slug}`} target="_blank" className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gold-500/15 text-gold-200 text-xs font-semibold">
            Live Cafe <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button onClick={() => logout().then(() => navigate('/login'))} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-cream-100/20 text-xs hover:bg-cream-50/10">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-cream-50 border-b border-cream-300 px-4 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2 overflow-x-auto">
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-espresso-900 whitespace-nowrap">
              {NAV.find((n) => n.id === tab)?.label}
            </h1>
            <select value={tab} onChange={(e) => setTab(e.target.value)} className="lg:hidden px-2.5 py-1.5 rounded-xl border border-cream-300 text-xs bg-white">
              {NAV.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/verify" className="px-3 py-1.5 rounded-full border border-caramel-400 text-xs font-semibold text-caramel-800 hover:bg-cream-200">
              QR Scanner
            </Link>
            <button onClick={load} className="p-2 rounded-full border border-cream-300 hover:bg-cream-200"><RefreshCw className="w-4 h-4" /></button>
          </div>
        </header>

        <main className="p-4 sm:p-7 space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && overview?.stats && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Customers', value: overview.stats.totalCustomers },
                  { label: 'Total Spins', value: overview.stats.totalSpins },
                  { label: 'Coupons Redeemed', value: overview.stats.redeemedCoupons },
                  { label: 'Menu Products', value: overview.stats.totalProducts },
                  { label: 'Categories', value: overview.stats.totalCategories },
                  { label: 'Active Plan', value: (overview.tenant?.currentPlanSlug || 'starter').toUpperCase() },
                  { label: 'WhatsApp', value: overview.stats.whatsappStatus },
                  { label: 'Google Sheets', value: overview.stats.googleSheetsStatus },
                ].map((k) => (
                  <div key={k.label} className="bg-cream-50 border border-cream-300 rounded-2xl p-4 shadow-soft">
                    <p className="text-[10px] uppercase tracking-wider text-espresso-500 font-semibold">{k.label}</p>
                    <p className="font-serif text-xl sm:text-2xl font-bold text-espresso-950 mt-1 truncate">{k.value}</p>
                  </div>
                ))}
              </div>
              <div className="bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
                <h2 className="font-serif text-lg font-semibold mb-4">Discount Distribution</h2>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.stats.discountDistribution}>
                      <XAxis dataKey="label" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8E5A31" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* MENU PRODUCTS */}
          {tab === 'menu' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <input placeholder="Search products..." value={prodSearch} onChange={(e) => setProdSearch(e.target.value)} className="px-3.5 py-2 rounded-xl bg-white border border-cream-300 text-sm flex-1 min-w-[180px]" />
                <select value={prodFilterCat} onChange={(e) => setProdFilterCat(e.target.value)} className="px-3 py-2 rounded-xl bg-white border border-cream-300 text-sm">
                  <option value="ALL">All Categories</option>
                  {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
                <div className="flex items-center gap-1.5">
                  <input type="number" placeholder="% Price ±" value={bulkPct} onChange={(e) => setBulkPct(e.target.value)} className="w-24 px-2.5 py-2 rounded-xl bg-white border border-cream-300 text-xs" />
                  <button
                    onClick={() => saasApi.tenantBulkPrice({ percentChange: Number(bulkPct), categoryId: prodFilterCat }).then((r) => { toast.success(r.message); setBulkPct(''); load(); }).catch((e) => toast.error(e.message))}
                    className="px-3 py-2 rounded-xl border border-cream-300 bg-white text-xs font-semibold"
                  >
                    Bulk Update
                  </button>
                </div>
                <button
                  onClick={() => setProdModal({ name: '', description: '', categoryId: categories[0]?._id || '', price: 99, foodType: 'veg', variants: [], addons: [], isAvailable: true, isFeatured: false, isBestseller: false, imageUrl: '' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold"
                >
                  <Plus className="w-4 h-4 text-gold-300" /> Add Product
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((p) => (
                  <div key={p._id} className="bg-cream-50 border border-cream-300 rounded-2xl p-4 shadow-soft flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className={`inline-block w-2.5 h-2.5 rounded-full mr-1.5 ${p.foodType === 'non_veg' ? 'bg-rose-600' : p.foodType === 'egg' ? 'bg-amber-500' : 'bg-emerald-600'}`} />
                          <span className="font-serif font-semibold text-base">{p.name}</span>
                          <p className="text-[11px] text-caramel-700">{p.categoryId?.name}</p>
                        </div>
                        <span className="font-serif font-bold text-lg">₹{p.price}</span>
                      </div>
                      <p className="text-xs text-espresso-600 mt-1.5 line-clamp-2">{p.description}</p>
                      {p.variants?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {p.variants.map((v, i) => <span key={i} className="px-2 py-0.5 rounded-full bg-cream-200 text-[10px] font-medium">{v.name}: ₹{v.price}</span>)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-cream-200 text-xs">
                      <button
                        onClick={() => saasApi.tenantUpdateProduct(p._id, { isAvailable: !p.isAvailable }).then(load)}
                        className={`px-2.5 py-1 rounded-full font-semibold ${p.isAvailable ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}
                      >
                        {p.isAvailable ? 'In Stock' : 'Out of Stock'}
                      </button>
                      <div className="flex gap-2">
                        <button onClick={() => setProdModal({ ...p, categoryId: p.categoryId?._id || p.categoryId })} className="text-caramel-700 font-semibold">Edit</button>
                        <button onClick={() => saasApi.tenantDuplicateProduct(p._id).then(() => { toast.success('Duplicated!'); load(); })} className="text-espresso-600"><Copy className="w-3.5 h-3.5" /></button>
                        <button onClick={() => saasApi.tenantDeleteProduct(p._id).then(() => { toast.success('Deleted'); load(); })} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {tab === 'categories' && (
            <div className="space-y-4 max-w-3xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saasApi.tenantCreateCategory({ name: catName }).then(() => { toast.success('Category added!'); setCatName(''); load(); }).catch((er) => toast.error(er.message));
                }}
                className="flex gap-2"
              >
                <input required placeholder="New Category Name (e.g. Signature Brews)" value={catName} onChange={(e) => setCatName(e.target.value)} className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-cream-300 text-sm" />
                <button className="px-5 py-2.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">Add Category</button>
              </form>
              <div className="bg-cream-50 border border-cream-300 rounded-3xl divide-y divide-cream-200 shadow-soft">
                {categories.map((c) => (
                  <div key={c._id} className="px-5 py-3 flex items-center justify-between gap-2 text-sm">
                    <div><b>{c.name}</b> <span className="text-xs text-espresso-500">({c.productsCount} items)</span></div>
                    <button onClick={() => saasApi.tenantDeleteCategory(c._id).then(() => { toast.success('Removed'); load(); })} className="text-rose-600 text-xs font-semibold">Delete</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CUSTOMERS */}
          {tab === 'customers' && (
            <div className="space-y-3">
              <button
                onClick={async () => {
                  const res = await saasApi.tenantExportCustomers();
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `customers-${slug}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5 text-gold-300" /> Export CSV
              </button>
              <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
                <table className="w-full text-sm text-left">
                  <thead className="bg-cream-200/70 text-[11px] uppercase"><tr><th className="py-3 px-4">ID</th><th className="py-3 px-4">Name</th><th className="py-3 px-4">Mobile</th><th className="py-3 px-4">Discount</th><th className="py-3 px-4">Coupon</th><th className="py-3 px-4">Status</th></tr></thead>
                  <tbody className="divide-y divide-cream-200">
                    {customers.map((c) => (
                      <tr key={c._id}><td className="py-2.5 px-4 font-mono text-xs">{c.customerId}</td><td className="py-2.5 px-4 font-medium">{c.fullName}</td><td className="py-2.5 px-4 font-mono text-xs">{c.mobileNumber}</td><td className="py-2.5 px-4 font-bold">{c.winningDiscount ?? '—'}%</td><td className="py-2.5 px-4 font-mono text-xs">{c.couponCode || '—'}</td><td className="py-2.5 px-4 text-xs">{c.couponStatus}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CAMPAIGNS */}
          {tab === 'campaigns' && campaign && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saasApi.tenantUpdateCampaign(campaign).then((r) => { toast.success(r.message); setCampaign(r.campaign); }).catch((er) => toast.error(er.message));
              }}
              className="max-w-2xl bg-cream-50 border border-cream-300 rounded-3xl p-6 space-y-4 shadow-soft"
            >
              <label className="flex items-center gap-3 text-sm font-semibold">
                <input type="checkbox" checked={campaign.isEnabled} onChange={(e) => setCampaign({ ...campaign, isEnabled: e.target.checked })} />
                Enable Spin & Win Campaign
              </label>
              <input value={campaign.name} onChange={(e) => setCampaign({ ...campaign, name: e.target.value })} placeholder="Campaign Title" className="w-full px-4 py-2.5 rounded-xl bg-white border border-cream-300 text-sm" />
              <div className="grid grid-cols-3 gap-3 text-xs">
                <label>Max Discount %<input type="number" max={25} value={campaign.maxDiscount} onChange={(e) => setCampaign({ ...campaign, maxDiscount: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 rounded-lg bg-white border border-cream-300" /></label>
                <label>Expiry (Days)<input type="number" value={campaign.couponExpiryDays} onChange={(e) => setCampaign({ ...campaign, couponExpiryDays: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 rounded-lg bg-white border border-cream-300" /></label>
                <label>Min Order (₹)<input type="number" value={campaign.minPurchaseAmount} onChange={(e) => setCampaign({ ...campaign, minPurchaseAmount: Number(e.target.value) })} className="w-full mt-1 px-3 py-2 rounded-lg bg-white border border-cream-300" /></label>
              </div>
              <button className="px-6 py-3 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">Save Campaign</button>
            </form>
          )}

          {/* QR CODES */}
          {tab === 'qr' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-cream-50 border border-cream-300 rounded-3xl p-6 text-center shadow-soft space-y-3">
                <h2 className="font-serif text-xl font-semibold">Main Digital Menu QR</h2>
                <div className="inline-block p-4 bg-white rounded-2xl border border-cream-300">
                  <QRCodeSVG id="main-menu-qr-svg" value={menuUrl} size={180} fgColor="#1E130D" />
                </div>
                <p className="text-xs font-mono text-espresso-600 break-all">{menuUrl}</p>
                <div className="flex justify-center gap-2">
                  <button onClick={() => downloadQrSvg('main-menu-qr-svg', `${slug}-menu-qr.svg`)} className="px-4 py-2 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">Download SVG</button>
                  <button onClick={() => navigator.clipboard.writeText(menuUrl).then(() => toast.success('Copied!'))} className="px-4 py-2 rounded-full border border-cream-300 bg-white text-xs font-semibold">Copy Link</button>
                </div>
              </div>
              <div className="bg-cream-50 border border-cream-300 rounded-3xl p-6 text-center shadow-soft space-y-3">
                <h2 className="font-serif text-xl font-semibold">Table Reward QR (3-Field Instant QR)</h2>
                <p className="text-xs text-espresso-600">Opens clean Name · Mobile · DOB form (no login needed)</p>
                <input placeholder="Table Number" value={tableNo} onChange={(e) => setTableNo(e.target.value)} className="w-32 text-center px-3 py-1.5 rounded-xl bg-white border border-cream-300 text-sm" />
                <div className="block">
                  <div className="inline-block p-4 bg-white rounded-2xl border border-cream-300">
                    <QRCodeCanvas id="table-qr-canvas" value={tableUrl} size={180} fgColor="#1E130D" />
                  </div>
                </div>
                <p className="text-xs font-mono text-espresso-600 break-all">{tableUrl}</p>
                <button
                  onClick={() => {
                    const c = document.getElementById('table-qr-canvas');
                    if (!c) return;
                    const a = document.createElement('a');
                    a.href = c.toDataURL('image/png');
                    a.download = `${slug}-table-${tableNo}.png`;
                    a.click();
                  }}
                  className="px-4 py-2 rounded-full bg-caramel-600 text-white text-xs font-semibold"
                >
                  Download PNG
                </button>
              </div>
            </div>
          )}

          {/* WEBSITE CUSTOMIZER */}
          {tab === 'website' && website && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saasApi.tenantUpdateWebsite(website).then((r) => { toast.success(r.message); setWebsite(r.settings); }).catch((er) => toast.error(er.message));
              }}
              className="max-w-3xl bg-cream-50 border border-cream-300 rounded-3xl p-6 space-y-4 shadow-soft text-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={website.cafeName || ''} onChange={(e) => setWebsite({ ...website, cafeName: e.target.value })} placeholder="Cafe Name" className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
                <input value={website.tagline || ''} onChange={(e) => setWebsite({ ...website, tagline: e.target.value })} placeholder="Tagline" className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
                <input value={website.contactNumber || ''} onChange={(e) => setWebsite({ ...website, contactNumber: e.target.value })} placeholder="Contact Number" className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
                <input value={website.whatsappNumber || ''} onChange={(e) => setWebsite({ ...website, whatsappNumber: e.target.value })} placeholder="WhatsApp Number" className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
                <input value={website.openingHours || ''} onChange={(e) => setWebsite({ ...website, openingHours: e.target.value })} placeholder="Opening Hours" className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
                <textarea rows={3} value={website.aboutUs || ''} onChange={(e) => setWebsite({ ...website, aboutUs: e.target.value })} placeholder="About Us" className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
                <select value={website.themeTemplate} onChange={(e) => setWebsite({ ...website, themeTemplate: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300">
                  <option value="espresso-luxe">Espresso Luxe</option>
                  <option value="minimal-cream">Minimal Cream</option>
                  <option value="modern-noir">Modern Noir</option>
                  <option value="caramel-warm">Caramel Warm</option>
                </select>
                <select value={website.menuLayout} onChange={(e) => setWebsite({ ...website, menuLayout: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300">
                  <option value="grid">Grid Menu</option>
                  <option value="list">List Menu</option>
                  <option value="magazine">Magazine Layout</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={Boolean(website.onlineOrderingEnabled)} onChange={(e) => setWebsite({ ...website, onlineOrderingEnabled: e.target.checked })} />
                Enable Optional Online Table Ordering Cart on Customer Menu
              </label>
              <button className="px-6 py-3 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">Save & Publish Changes</button>
            </form>
          )}

          {/* INTEGRATIONS */}
          {tab === 'integrations' && integrations && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saasApi.tenantSaveWhatsApp(waForm).then((r) => toast.success(r.message)).catch((er) => toast.error(er.message));
                }}
                className="bg-cream-50 border border-cream-300 rounded-3xl p-6 space-y-3 shadow-soft text-sm"
              >
                <h2 className="font-serif text-xl font-semibold">WhatsApp Business (Encrypted)</h2>
                <label className="flex items-center gap-2"><input type="checkbox" checked={waForm.enabled} onChange={(e) => setWaForm({ ...waForm, enabled: e.target.checked })} /> Enable WhatsApp</label>
                <select value={waForm.provider} onChange={(e) => setWaForm({ ...waForm, provider: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300">
                  <option value="meta">Meta Cloud API</option>
                  <option value="twilio">Twilio</option>
                  <option value="aisensy">AiSensy</option>
                  <option value="interakt">Interakt</option>
                </select>
                {waForm.provider === 'meta' && (
                  <>
                    <input placeholder="Phone Number ID" value={waForm.phoneNumberId || ''} onChange={(e) => setWaForm({ ...waForm, phoneNumberId: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                    <input type="password" placeholder="Access Token (encrypted)" value={waForm.accessToken} onChange={(e) => setWaForm({ ...waForm, accessToken: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                  </>
                )}
                {waForm.provider === 'twilio' && (
                  <>
                    <input placeholder="Twilio Account SID" value={waForm.twilioAccountSid || ''} onChange={(e) => setWaForm({ ...waForm, twilioAccountSid: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                    <input type="password" placeholder="Twilio Auth Token" value={waForm.twilioAuthToken} onChange={(e) => setWaForm({ ...waForm, twilioAuthToken: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                  </>
                )}
                {(waForm.provider === 'aisensy' || waForm.provider === 'interakt') && (
                  <input type="password" placeholder="Provider API Key" value={waForm.apiKey} onChange={(e) => setWaForm({ ...waForm, apiKey: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                )}
                <button className="w-full py-2.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">Save WhatsApp Config</button>
              </form>

              <div className="bg-cream-50 border border-cream-300 rounded-3xl p-6 space-y-3 shadow-soft text-sm h-fit">
                <h2 className="font-serif text-xl font-semibold">Google Sheets Integration</h2>
                <input placeholder="Google Spreadsheet URL or ID" value={googleSheetUrl} onChange={(e) => setGoogleSheetUrl(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                <div className="flex gap-2">
                  <button onClick={() => saasApi.tenantSaveGoogle({ spreadsheetId: googleSheetUrl }).then((r) => toast.success(r.message))} className="flex-1 py-2.5 rounded-full bg-emerald-700 text-white text-xs font-semibold">Connect Sheet</button>
                  <button onClick={() => saasApi.tenantSaveGoogle({ disconnect: true }).then(() => { setGoogleSheetUrl(''); toast.success('Disconnected'); })} className="px-4 py-2.5 rounded-full border border-cream-300 bg-white text-xs font-semibold">Disconnect</button>
                </div>
              </div>
            </div>
          )}

          {/* STAFF */}
          {tab === 'staff' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-cream-50 border border-cream-300 rounded-3xl p-5 shadow-soft divide-y divide-cream-200">
                {staff.map((m) => (
                  <div key={m._id} className="py-3 flex justify-between items-center text-sm">
                    <div><b>{m.name}</b><div className="text-xs text-espresso-500">{m.email}</div></div>
                    <span className="px-2.5 py-0.5 rounded-full bg-espresso-900 text-gold-200 text-[10px] font-bold uppercase">{m.role}</span>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saasApi.tenantCreateStaff(newStaff).then(() => { toast.success('Team member added!'); setNewStaff({ name: '', email: '', password: '', role: 'staff' }); load(); }).catch((er) => toast.error(er.message));
                }}
                className="lg:col-span-5 bg-cream-50 border border-cream-300 rounded-3xl p-5 shadow-soft space-y-3 h-fit text-sm"
              >
                <h2 className="font-serif text-lg font-semibold">Add Manager / Staff</h2>
                <input required placeholder="Full Name" value={newStaff.name} onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                <input required type="email" placeholder="Email" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                <input required minLength={8} type="password" placeholder="Password" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300" />
                <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white border border-cream-300">
                  <option value="staff">Staff (QR Scanner & Redeem)</option>
                  <option value="manager">Manager (Menu & Customers)</option>
                </select>
                <button className="w-full py-2.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">Create Account</button>
              </form>
            </div>
          )}

          {/* BILLING & SUBSCRIPTION */}
          {tab === 'billing' && billing && (
            <div className="space-y-6">
              <div className="bg-espresso-950 text-cream-50 rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-widest text-gold-300 font-semibold">Current Subscription</p>
                  <h2 className="font-serif text-3xl font-bold mt-1">{(billing.tenant?.currentPlanSlug || '').toUpperCase()} ({billing.tenant?.status})</h2>
                  <p className="text-xs text-cream-300 mt-1">Valid until {formatShortDate(billing.tenant?.subscriptionEndsAt)}</p>
                </div>
                {!billing.razorpayConfigured && (
                  <span className="text-xs px-3 py-1.5 rounded-full bg-amber-950/60 border border-amber-400/40 text-amber-200">
                    Razorpay keys pending in server env
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {billing.plans.map((p) => (
                  <div key={p.slug} className="bg-cream-50 border border-cream-300 rounded-3xl p-5 shadow-soft space-y-3">
                    <h3 className="font-serif text-xl font-semibold">{p.name}</h3>
                    <p className="font-serif text-3xl font-bold">₹{p.pricing.monthly}<span className="text-xs font-sans font-normal"> / mo</span></p>
                    <button onClick={() => handleRazorpayCheckout(p.slug, 'monthly')} className="w-full py-2.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">Pay Monthly (Razorpay)</button>
                    <button onClick={() => handleRazorpayCheckout(p.slug, 'yearly')} className="w-full py-2.5 rounded-full border border-caramel-400 text-caramel-800 text-xs font-semibold">Pay Yearly — ₹{p.pricing.yearly}</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Create/Edit Modal */}
      {prodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/70 p-4">
          <form onSubmit={handleSaveProduct} className="bg-cream-50 border border-cream-300 rounded-3xl max-w-lg w-full p-6 shadow-luxe space-y-3 max-h-[90vh] overflow-y-auto text-sm">
            <h2 className="font-serif text-xl font-semibold">{prodModal._id ? 'Edit Product' : 'Add Product'}</h2>
            <input required placeholder="Product Name" value={prodModal.name} onChange={(e) => setProdModal({ ...prodModal, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
            <textarea rows={2} placeholder="Description" value={prodModal.description} onChange={(e) => setProdModal({ ...prodModal, description: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
            <div className="grid grid-cols-2 gap-3">
              <select value={prodModal.categoryId} onChange={(e) => setProdModal({ ...prodModal, categoryId: e.target.value })} className="px-3 py-2.5 rounded-xl bg-white border border-cream-300">
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              <input required type="number" placeholder="Price (₹)" value={prodModal.price} onChange={(e) => setProdModal({ ...prodModal, price: Number(e.target.value) })} className="px-3 py-2.5 rounded-xl bg-white border border-cream-300" />
              <select value={prodModal.foodType} onChange={(e) => setProdModal({ ...prodModal, foodType: e.target.value })} className="px-3 py-2.5 rounded-xl bg-white border border-cream-300">
                <option value="veg">Vegetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="egg">Contains Egg</option>
              </select>
              <label className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-cream-200 cursor-pointer text-xs font-semibold">
                <Upload className="w-3.5 h-3.5" /> Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadImage(e.target.files[0], (url) => setProdModal((m) => ({ ...m, imageUrl: url })))} />
              </label>
            </div>
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={prodModal.isFeatured} onChange={(e) => setProdModal({ ...prodModal, isFeatured: e.target.checked })} /> Featured</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={prodModal.isBestseller} onChange={(e) => setProdModal({ ...prodModal, isBestseller: e.target.checked })} /> Bestseller</label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={prodModal.isAvailable} onChange={(e) => setProdModal({ ...prodModal, isAvailable: e.target.checked })} /> Available</label>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setProdModal(null)} className="flex-1 py-2.5 rounded-full border border-cream-300 bg-white font-semibold">Cancel</button>
              <button type="submit" className="flex-1 py-2.5 rounded-full bg-espresso-900 text-cream-50 font-semibold">Save Product</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
