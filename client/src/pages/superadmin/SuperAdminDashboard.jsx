import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  CreditCard,
  Layers,
  Receipt,
  Users,
  Mail,
  Shield,
  LogOut,
  Plus,
  Search,
  X,
  Trash2,
  Copy,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../../components/NexoraLogo';
import { useSaasAuth } from '../../context/SaasAuthContext';
import { saasApi } from '../../lib/saasApi';
import { formatShortDate } from '../../lib/utils';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'cafes', label: 'Cafes', icon: Store },
  { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
  { id: 'plans', label: 'Plans', icon: Layers },
  { id: 'payments', label: 'Payments & Invoices', icon: Receipt },
  { id: 'users', label: 'Platform Users', icon: Users },
  { id: 'emails', label: 'Email Logs', icon: Mail },
  { id: 'audit', label: 'Audit Logs', icon: Shield },
];

const PIE_COLORS = ['#8E5A31', '#C9A227', '#2D1D14'];

function Pill({ text }) {
  const styles = {
    ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    SENT: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    TRIAL: 'bg-sky-50 text-sky-800 border-sky-200',
    PENDING_ACTIVATION: 'bg-amber-50 text-amber-800 border-amber-200',
    GRACE_PERIOD: 'bg-amber-50 text-amber-800 border-amber-200',
    EXPIRED: 'bg-rose-50 text-rose-800 border-rose-200',
    SUSPENDED: 'bg-rose-50 text-rose-800 border-rose-200',
    FAILED: 'bg-rose-50 text-rose-800 border-rose-200',
    NOT_CONFIGURED: 'bg-stone-100 text-stone-700 border-stone-300',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles[text] || 'bg-cream-200 text-espresso-800 border-cream-300'}`}>
      {text}
    </span>
  );
}

export function SuperAdminDashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading, logout } = useSaasAuth();
  const [section, setSection] = useState('overview');

  const [overview, setOverview] = useState(null);
  const [cafes, setCafes] = useState([]);
  const [cafeSearch, setCafeSearch] = useState('');
  const [cafeStatus, setCafeStatus] = useState('ALL');
  const [selectedCafe, setSelectedCafe] = useState(null);
  const [addModal, setAddModal] = useState(false);
  const [newCafe, setNewCafe] = useState({
    cafeName: '', ownerName: '', ownerEmail: '', ownerMobile: '',
    address: '', city: '', state: '', pinCode: '',
    planSlug: 'professional', billingCycle: 'monthly', trialDays: 14,
  });
  const [createdInviteUrl, setCreatedInviteUrl] = useState('');

  const [plans, setPlans] = useState([]);
  const [subs, setSubs] = useState([]);
  const [paymentsData, setPaymentsData] = useState({ payments: [], invoices: [] });
  const [users, setUsers] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'super_admin')) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const loadSection = useCallback(async () => {
    try {
      if (section === 'overview') {
        const res = await saasApi.superOverview();
        setOverview(res.overview);
      } else if (section === 'cafes') {
        const res = await saasApi.superListCafes({ search: cafeSearch, status: cafeStatus });
        setCafes(res.cafes || []);
      } else if (section === 'plans') {
        const res = await saasApi.superListPlans();
        setPlans(res.plans || []);
      } else if (section === 'subscriptions') {
        const res = await saasApi.superSubscriptions();
        setSubs(res.subscriptions || []);
      } else if (section === 'payments') {
        const res = await saasApi.superPayments();
        setPaymentsData({ payments: res.payments || [], invoices: res.invoices || [] });
      } else if (section === 'users') {
        const res = await saasApi.superUsers();
        setUsers(res.users || []);
      } else if (section === 'emails') {
        const res = await saasApi.superEmailLogs();
        setEmailLogs(res.logs || []);
      } else if (section === 'audit') {
        const res = await saasApi.superAuditLogs();
        setAuditLogs(res.logs || []);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load data.');
    }
  }, [section, cafeSearch, cafeStatus]);

  useEffect(() => {
    if (user?.role === 'super_admin') loadSection();
  }, [user, loadSection]);

  const handleCreateCafe = async (e) => {
    e.preventDefault();
    try {
      const res = await saasApi.superCreateCafe(newCafe);
      toast.success(res.message);
      setCreatedInviteUrl(res.setupUrl || '');
      setNewCafe({
        cafeName: '', ownerName: '', ownerEmail: '', ownerMobile: '',
        address: '', city: '', state: '', pinCode: '',
        planSlug: 'professional', billingCycle: 'monthly', trialDays: 14,
      });
      setSection('cafes');
      loadSection();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCafeAction = async (id, payload) => {
    try {
      const res = await saasApi.superCafeAction(id, payload);
      toast.success(res.message);
      if (res.setupUrl) {
        await navigator.clipboard.writeText(res.setupUrl).catch(() => {});
        toast('Activation link copied to clipboard!', { icon: '📋' });
      }
      if (res.resetUrl) {
        await navigator.clipboard.writeText(res.resetUrl).catch(() => {});
        toast('Reset link copied to clipboard!', { icon: '🔑' });
      }
      const det = await saasApi.superCafeDetail(id);
      setSelectedCafe(det);
      loadSection();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteCafe = async (cafe) => {
    if (!window.confirm(`Permanently delete "${cafe.name}" and ALL its data? This cannot be undone.`)) return;
    try {
      await saasApi.superDeleteCafe(cafe._id);
      toast.success('Cafe deleted.');
      setSelectedCafe(null);
      loadSection();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSavePlan = async (plan) => {
    try {
      await saasApi.superUpdatePlan(plan.slug, {
        name: plan.name,
        pricing: plan.pricing,
        trialDays: plan.trialDays,
        gstRate: plan.gstRate,
        features: plan.features,
      });
      toast.success(`${plan.name} plan saved!`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (authLoading || !user) return null;

  return (
    <div className="min-h-screen flex bg-cream-100 text-espresso-900">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-espresso-950 text-cream-100 hidden lg:flex flex-col border-r border-espresso-800">
        <div className="h-16 px-5 flex items-center border-b border-espresso-800">
          <Link to="/"><NexoraLogo variant="light" size="sm" showSubtitle /></Link>
        </div>
        <div className="px-4 py-3 text-[10px] uppercase tracking-[0.22em] text-gold-300 font-semibold">
          Super Admin Console
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? 'bg-gold-500/20 text-gold-200 border border-gold-300/30' : 'text-cream-300/80 hover:bg-cream-50/5'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-4 border-t border-espresso-800 space-y-2">
          <p className="text-xs text-cream-400 truncate">{user.email}</p>
          <button onClick={() => logout().then(() => navigate('/login'))} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-cream-100/20 text-xs hover:bg-cream-50/10">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-cream-50 border-b border-cream-300 px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3 overflow-x-auto">
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-espresso-900 whitespace-nowrap">
              {NAV.find((n) => n.id === section)?.label}
            </h1>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="lg:hidden px-3 py-1.5 rounded-xl border border-cream-300 text-xs bg-white"
            >
              {NAV.map((n) => <option key={n.id} value={n.id}>{n.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadSection} className="p-2 rounded-full border border-cream-300 hover:bg-cream-200"><RefreshCw className="w-4 h-4" /></button>
            <button onClick={() => { setCreatedInviteUrl(''); setAddModal(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold hover:bg-espresso-800">
              <Plus className="w-4 h-4 text-gold-300" /> Add Cafe
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-7 space-y-6">
          {/* OVERVIEW */}
          {section === 'overview' && overview && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-4">
                {[
                  { label: 'Total Cafes', value: overview.totalCafes },
                  { label: 'Active Paid', value: overview.activeCafes },
                  { label: 'Trial Cafes', value: overview.trialCafes },
                  { label: 'Expired / Grace', value: overview.expiredCafes },
                  { label: 'MRR (Est.)', value: `₹${overview.mrr.toLocaleString('en-IN')}` },
                  { label: 'ARR (Est.)', value: `₹${overview.arr.toLocaleString('en-IN')}` },
                  { label: 'Total Revenue', value: `₹${overview.totalRevenue.toLocaleString('en-IN')}` },
                  { label: 'Pending Payments', value: overview.pendingPayments },
                  { label: 'Renewals (14d)', value: overview.upcomingRenewals },
                  { label: 'New Cafes (30d)', value: overview.newCafes30d },
                  { label: 'Conversion Rate', value: `${overview.conversionRate}%` },
                  { label: 'Total Customers', value: overview.totalCustomers },
                ].map((k) => (
                  <div key={k.label} className="bg-cream-50 border border-cream-300 rounded-2xl p-4 shadow-soft">
                    <p className="text-[11px] uppercase tracking-wider text-espresso-500 font-semibold">{k.label}</p>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-espresso-950 mt-1">{k.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
                  <h2 className="font-serif text-lg font-semibold mb-4">Monthly Revenue (₹)</h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.revenueByMonth.length ? overview.revenueByMonth : [{ month: 'Current', revenue: overview.mrr }]}>
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#C9A227" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="lg:col-span-4 bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
                  <h2 className="font-serif text-lg font-semibold mb-4">Plan Distribution</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={overview.planDistribution} dataKey="count" nameKey="plan" innerRadius={45} outerRadius={80} label>
                          {overview.planDistribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* CAFES */}
          {section === 'cafes' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-caramel-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input placeholder="Search cafe name, ID, owner, city..." value={cafeSearch} onChange={(e) => setCafeSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-cream-300 text-sm" />
                </div>
                <select value={cafeStatus} onChange={(e) => setCafeStatus(e.target.value)} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300 text-sm">
                  <option value="ALL">All Statuses</option>
                  {['ACTIVE', 'TRIAL', 'PENDING_ACTIVATION', 'EXPIRED', 'SUSPENDED'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
                <table className="w-full text-sm text-left">
                  <thead className="bg-cream-200/70 text-[11px] uppercase tracking-wider text-espresso-700">
                    <tr>
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Cafe</th>
                      <th className="py-3 px-4">Owner</th>
                      <th className="py-3 px-4">Plan</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Customers</th>
                      <th className="py-3 px-4">Products</th>
                      <th className="py-3 px-4">Expiry</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200">
                    {cafes.map((c) => (
                      <tr key={c._id} onClick={() => saasApi.superCafeDetail(c._id).then(setSelectedCafe)} className="hover:bg-cream-100 cursor-pointer">
                        <td className="py-3 px-4 font-mono text-xs">{c.cafeId}</td>
                        <td className="py-3 px-4 font-semibold">{c.name}<div className="text-[11px] text-espresso-500 font-normal">/cafe/{c.slug}</div></td>
                        <td className="py-3 px-4 text-xs">{c.ownerName}<div className="text-espresso-500">{c.ownerEmail}</div></td>
                        <td className="py-3 px-4 uppercase text-xs font-bold">{c.currentPlanSlug}</td>
                        <td className="py-3 px-4"><Pill text={c.status} /></td>
                        <td className="py-3 px-4">{c.customersCount}</td>
                        <td className="py-3 px-4">{c.productsCount}</td>
                        <td className="py-3 px-4 text-xs">{formatShortDate(c.subscriptionEndsAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PLANS EDITOR */}
          {section === 'plans' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {plans.map((p, idx) => (
                <div key={p.slug} className="bg-cream-50 border border-cream-300 rounded-3xl p-6 space-y-3 shadow-soft">
                  <h3 className="font-serif text-xl font-semibold uppercase">{p.name}</h3>
                  {['monthly', 'quarterly', 'half_yearly', 'yearly'].map((cycle) => (
                    <div key={cycle} className="flex items-center justify-between gap-2 text-xs">
                      <span className="capitalize font-medium text-espresso-700">{cycle.replace('_', ' ')} (₹)</span>
                      <input
                        type="number"
                        value={p.pricing[cycle]}
                        onChange={(e) => {
                          const next = [...plans];
                          next[idx] = { ...p, pricing: { ...p.pricing, [cycle]: Number(e.target.value) } };
                          setPlans(next);
                        }}
                        className="w-28 px-3 py-1.5 rounded-lg border border-cream-300 bg-white font-semibold"
                      />
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span>Trial Days</span>
                    <input
                      type="number"
                      value={p.trialDays}
                      onChange={(e) => {
                        const next = [...plans];
                        next[idx] = { ...p, trialDays: Number(e.target.value) };
                        setPlans(next);
                      }}
                      className="w-28 px-3 py-1.5 rounded-lg border border-cream-300 bg-white"
                    />
                  </div>
                  <button onClick={() => handleSavePlan(p)} className="w-full py-2.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">
                    Save {p.name} Plan
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* SUBSCRIPTIONS */}
          {section === 'subscriptions' && (
            <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream-200/70 text-[11px] uppercase text-espresso-700">
                  <tr><th className="py-3 px-4">Cafe</th><th className="py-3 px-4">Plan</th><th className="py-3 px-4">Cycle</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Ends</th></tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {subs.map((s) => (
                    <tr key={s._id}>
                      <td className="py-3 px-4 font-semibold">{s.tenantId?.name || '—'}</td>
                      <td className="py-3 px-4 uppercase text-xs font-bold">{s.planSlug}</td>
                      <td className="py-3 px-4 text-xs capitalize">{s.billingCycle}</td>
                      <td className="py-3 px-4"><Pill text={s.status} /></td>
                      <td className="py-3 px-4 text-xs">{formatShortDate(s.endsAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PAYMENTS & INVOICES */}
          {section === 'payments' && (
            <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream-200/70 text-[11px] uppercase text-espresso-700">
                  <tr><th className="py-3 px-4">Cafe</th><th className="py-3 px-4">Plan</th><th className="py-3 px-4">Amount</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Order ID</th></tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {paymentsData.payments.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-xs text-espresso-500">No subscription payments recorded yet.</td></tr>
                  ) : paymentsData.payments.map((p) => (
                    <tr key={p._id}>
                      <td className="py-3 px-4 font-semibold">{p.tenantId?.name || '—'}</td>
                      <td className="py-3 px-4 uppercase text-xs">{p.planSlug} ({p.billingCycle})</td>
                      <td className="py-3 px-4 font-semibold">₹{p.totalAmount}</td>
                      <td className="py-3 px-4"><Pill text={p.status} /></td>
                      <td className="py-3 px-4 font-mono text-xs">{p.razorpayOrderId || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* USERS */}
          {section === 'users' && (
            <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream-200/70 text-[11px] uppercase text-espresso-700">
                  <tr><th className="py-3 px-4">Name</th><th className="py-3 px-4">Email</th><th className="py-3 px-4">Role</th><th className="py-3 px-4">Cafe</th><th className="py-3 px-4">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 px-4 font-semibold">{u.name}</td>
                      <td className="py-3 px-4 text-xs">{u.email}</td>
                      <td className="py-3 px-4 uppercase text-xs font-bold">{u.role}</td>
                      <td className="py-3 px-4 text-xs">{u.tenantId?.name || 'Platform'}</td>
                      <td className="py-3 px-4"><Pill text={u.accountStatus} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* EMAIL LOGS */}
          {section === 'emails' && (
            <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream-200/70 text-[11px] uppercase text-espresso-700">
                  <tr><th className="py-3 px-4">Type</th><th className="py-3 px-4">To</th><th className="py-3 px-4">Subject</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Date</th></tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {emailLogs.length === 0 ? (
                    <tr><td colSpan={5} className="py-8 text-center text-xs text-espresso-500">No transactional emails logged yet.</td></tr>
                  ) : emailLogs.map((l) => (
                    <tr key={l._id}>
                      <td className="py-3 px-4 text-xs font-mono">{l.type}</td>
                      <td className="py-3 px-4 text-xs">{l.recipientEmail}</td>
                      <td className="py-3 px-4 text-xs">{l.subject}</td>
                      <td className="py-3 px-4"><Pill text={l.status} /></td>
                      <td className="py-3 px-4 text-xs">{formatShortDate(l.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* AUDIT LOGS */}
          {section === 'audit' && (
            <div className="bg-cream-50 border border-cream-300 rounded-3xl overflow-x-auto shadow-soft">
              <table className="w-full text-sm text-left">
                <thead className="bg-cream-200/70 text-[11px] uppercase text-espresso-700">
                  <tr><th className="py-3 px-4">Action</th><th className="py-3 px-4">Actor</th><th className="py-3 px-4">Role</th><th className="py-3 px-4">Cafe</th><th className="py-3 px-4">Date</th></tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {auditLogs.map((a) => (
                    <tr key={a._id}>
                      <td className="py-3 px-4 text-xs font-mono font-semibold">{a.action}</td>
                      <td className="py-3 px-4 text-xs">{a.actorEmail}</td>
                      <td className="py-3 px-4 text-xs uppercase">{a.actorRole}</td>
                      <td className="py-3 px-4 text-xs">{a.tenantId?.name || 'Platform'}</td>
                      <td className="py-3 px-4 text-xs">{formatShortDate(a.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>

      {/* Add Cafe Modal */}
      {addModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/70 p-4">
          <form onSubmit={handleCreateCafe} className="bg-cream-50 border border-cream-300 rounded-3xl max-w-lg w-full p-6 shadow-luxe space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-cream-300">
              <h2 className="font-serif text-2xl font-semibold">Register New Cafe</h2>
              <button type="button" onClick={() => setAddModal(false)}><X className="w-5 h-5" /></button>
            </div>
            {createdInviteUrl && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-semibold">Single-use Owner Setup Link:</p>
                <div className="flex gap-2 items-center">
                  <code className="break-all flex-1">{createdInviteUrl}</code>
                  <button type="button" onClick={() => navigator.clipboard.writeText(createdInviteUrl).then(() => toast.success('Copied!'))}><Copy className="w-4 h-4" /></button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input required placeholder="Cafe Name" value={newCafe.cafeName} onChange={(e) => setNewCafe({ ...newCafe, cafeName: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <input required placeholder="Owner Full Name" value={newCafe.ownerName} onChange={(e) => setNewCafe({ ...newCafe, ownerName: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <input required type="email" placeholder="Owner Email" value={newCafe.ownerEmail} onChange={(e) => setNewCafe({ ...newCafe, ownerEmail: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <input required placeholder="Owner Mobile" value={newCafe.ownerMobile} onChange={(e) => setNewCafe({ ...newCafe, ownerMobile: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <input placeholder="Address" value={newCafe.address} onChange={(e) => setNewCafe({ ...newCafe, address: e.target.value })} className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <input placeholder="City" value={newCafe.city} onChange={(e) => setNewCafe({ ...newCafe, city: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <input placeholder="State" value={newCafe.state} onChange={(e) => setNewCafe({ ...newCafe, state: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
              <select value={newCafe.planSlug} onChange={(e) => setNewCafe({ ...newCafe, planSlug: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300">
                <option value="starter">Starter Plan</option>
                <option value="professional">Professional Plan</option>
                <option value="premium">Premium Plan</option>
              </select>
              <input type="number" min="0" max="90" placeholder="Trial Days" value={newCafe.trialDays} onChange={(e) => setNewCafe({ ...newCafe, trialDays: e.target.value })} className="px-3.5 py-2.5 rounded-xl bg-white border border-cream-300" />
            </div>
            <button type="submit" className="w-full py-3 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">
              Create Cafe & Generate Secure Invite
            </button>
          </form>
        </div>
      )}

      {/* Cafe Detail Drawer */}
      {selectedCafe && (
        <div className="fixed inset-0 z-50 flex justify-end bg-espresso-950/60">
          <div className="w-full max-w-md bg-cream-50 h-full overflow-y-auto p-6 shadow-luxe space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-cream-300">
              <div>
                <p className="font-mono text-xs text-caramel-700">{selectedCafe.cafe.cafeId}</p>
                <h2 className="font-serif text-2xl font-semibold">{selectedCafe.cafe.name}</h2>
                <p className="text-xs text-espresso-600">{selectedCafe.cafe.ownerEmail} • /cafe/{selectedCafe.cafe.slug}</p>
              </div>
              <button onClick={() => setSelectedCafe(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white rounded-xl p-3 border border-cream-300"><b className="text-xl">{selectedCafe.usage.customersCount}</b><div className="text-[10px] uppercase">Customers</div></div>
              <div className="bg-white rounded-xl p-3 border border-cream-300"><b className="text-xl">{selectedCafe.usage.productsCount}</b><div className="text-[10px] uppercase">Products</div></div>
              <div className="bg-white rounded-xl p-3 border border-cream-300"><b className="text-xl">{selectedCafe.usage.categoriesCount}</b><div className="text-[10px] uppercase">Categories</div></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => handleCafeAction(selectedCafe.cafe._id, { action: 'activate' })} className="px-3 py-1.5 rounded-full bg-emerald-700 text-white text-xs font-semibold">Activate</button>
              <button onClick={() => handleCafeAction(selectedCafe.cafe._id, { action: 'suspend' })} className="px-3 py-1.5 rounded-full bg-rose-700 text-white text-xs font-semibold">Suspend</button>
              <button onClick={() => handleCafeAction(selectedCafe.cafe._id, { action: 'extend_subscription', extendDays: 30 })} className="px-3 py-1.5 rounded-full bg-espresso-900 text-cream-50 text-xs font-semibold">+30 Days</button>
              <button onClick={() => handleCafeAction(selectedCafe.cafe._id, { action: 'grant_complimentary', extendDays: 365 })} className="px-3 py-1.5 rounded-full bg-gold-500 text-espresso-950 text-xs font-bold">Comp 1 Yr</button>
              <button onClick={() => handleCafeAction(selectedCafe.cafe._id, { action: 'resend_invite' })} className="px-3 py-1.5 rounded-full border border-cream-300 bg-white text-xs font-semibold">Resend Invite</button>
              <button onClick={() => handleCafeAction(selectedCafe.cafe._id, { action: 'reset_owner_password' })} className="px-3 py-1.5 rounded-full border border-cream-300 bg-white text-xs font-semibold">Reset Password Link</button>
            </div>
            <div className="pt-3 border-t border-cream-300">
              <Link to={`/cafe/${selectedCafe.cafe.slug}`} target="_blank" className="block text-center py-2.5 rounded-full border border-caramel-400 text-sm font-semibold text-caramel-800 mb-2">
                Open Live Cafe Storefront ↗
              </Link>
              <button onClick={() => handleDeleteCafe(selectedCafe.cafe)} className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold">
                <Trash2 className="w-3.5 h-3.5" /> Delete Cafe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
