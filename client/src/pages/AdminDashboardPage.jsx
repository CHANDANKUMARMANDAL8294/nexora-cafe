import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  RotateCw,
  Ticket,
  CheckCircle2,
  Clock,
  Download,
  Search,
  RefreshCw,
  QrCode,
  Settings as SettingsIcon,
  LayoutDashboard,
  UserPlus,
  LogOut,
  FileSpreadsheet,
  MessageCircle,
  X,
  TicketCheck,
  AlertCircle,
  Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../components/NexoraLogo';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { QrCodeModal } from '../components/QrCodeModal';
import { InstallAppButton } from '../components/InstallAppButton';
import { useAdmin } from '../context/AdminContext';
import { api } from '../lib/api';
import { formatDateTime, formatShortDate, getPublicRegisterUrl } from '../lib/utils';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'settings', label: 'Campaign Settings', icon: SettingsIcon },
  { id: 'team', label: 'Team', icon: UserPlus },
];

export function AdminDashboardPage() {
  const { user, logout } = useAdmin();
  const [tab, setTab] = useState('overview');
  const [qrOpen, setQrOpen] = useState(false);

  // Overview
  const [statsData, setStatsData] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);

  // Customers
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [custLoading, setCustLoading] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    discount: 'ALL',
    couponStatus: 'ALL',
    sheetsStatus: 'ALL',
    startDate: '',
    endDate: '',
    page: 1,
  });
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [drawerBusy, setDrawerBusy] = useState(false);

  // Settings
  const [settingsForm, setSettingsForm] = useState(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Team
  const [team, setTeam] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [creatingUser, setCreatingUser] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await api.getAdminStats();
      setStatsData(res);
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard stats.');
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadCustomers = useCallback(async (activeFilters) => {
    setCustLoading(true);
    try {
      const res = await api.listCustomers({
        search: activeFilters.search,
        discount: activeFilters.discount,
        couponStatus: activeFilters.couponStatus,
        sheetsStatus: activeFilters.sheetsStatus,
        startDate: activeFilters.startDate,
        endDate: activeFilters.endDate,
        page: activeFilters.page,
        limit: 15,
      });
      setCustomers(res.customers);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(err.message || 'Failed to load customers.');
    } finally {
      setCustLoading(false);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await api.getAdminSettings();
      setSettingsForm(res.settings);
    } catch (err) {
      toast.error(err.message || 'Failed to load settings.');
    }
  }, []);

  const loadTeam = useCallback(async () => {
    try {
      const res = await api.listTeam();
      setTeam(res.users);
    } catch (err) {
      toast.error(err.message || 'Failed to load team accounts.');
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (tab === 'customers') loadCustomers(filters);
    if (tab === 'settings') loadSettings();
    if (tab === 'team') loadTeam();
  }, [tab, loadCustomers, loadSettings, loadTeam, filters]);

  const handleSyncAllSheets = async () => {
    setSyncingAll(true);
    try {
      const res = await api.syncAllSheets();
      if (res.success) toast.success(res.message);
      else toast(res.message, { icon: '⚠️' });
      loadStats();
      if (tab === 'customers') loadCustomers(filters);
    } catch (err) {
      toast.error(err.message || 'Sync request failed.');
    } finally {
      setSyncingAll(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.exportCustomersCsv({
        search: filters.search,
        discount: filters.discount,
        couponStatus: filters.couponStatus,
        sheetsStatus: filters.sheetsStatus,
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nexora-customers-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV export downloaded!');
    } catch (err) {
      toast.error(err.message || 'Export failed.');
    }
  };

  const handleStatusUpdate = async (customerId, status) => {
    setDrawerBusy(true);
    try {
      const res = await api.updateCouponStatus(customerId, status);
      toast.success(res.message);
      setSelectedCustomer(res.customer);
      loadCustomers(filters);
      loadStats();
    } catch (err) {
      toast.error(err.message || 'Status update failed.');
    } finally {
      setDrawerBusy(false);
    }
  };

  const handleRetrySheet = async (customerId) => {
    setDrawerBusy(true);
    try {
      const res = await api.syncSingleSheet(customerId);
      if (res.success) toast.success(res.message);
      else toast(res.message, { icon: '⚠️' });
      if (res.customer) setSelectedCustomer(res.customer);
      loadCustomers(filters);
      loadStats();
    } catch (err) {
      toast.error(err.message || 'Sheets retry failed.');
    } finally {
      setDrawerBusy(false);
    }
  };

  const handleRetryWhatsApp = async (customerId) => {
    setDrawerBusy(true);
    try {
      const res = await api.retrySingleWhatsApp(customerId);
      if (res.success) toast.success(res.message);
      else toast(res.message, { icon: '⚠️' });
      if (res.customer) setSelectedCustomer(res.customer);
      loadCustomers(filters);
      loadStats();
    } catch (err) {
      toast.error(err.message || 'WhatsApp retry failed.');
    } finally {
      setDrawerBusy(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settingsForm) return;

    const sum = settingsForm.probabilities.reduce((acc, p) => acc + Number(p.probability || 0), 0);
    if (Math.abs(sum - 100) > 0.01) {
      toast.error(`Probabilities must equal 100% (currently ${sum.toFixed(2)}%).`);
      return;
    }

    setSavingSettings(true);
    try {
      const res = await api.updateAdminSettings({
        campaignEnabled: settingsForm.campaignEnabled,
        campaignTitle: settingsForm.campaignTitle,
        probabilities: settingsForm.probabilities,
        couponExpiryDays: Number(settingsForm.couponExpiryDays),
        minPurchaseAmount: Number(settingsForm.minPurchaseAmount),
        redemptionRules: settingsForm.redemptionRules,
      });
      setSettingsForm(res.settings);
      toast.success(res.message);
      loadStats();
    } catch (err) {
      toast.error(err.message || 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      const res = await api.createTeamUser(newUser);
      toast.success(res.message);
      setNewUser({ name: '', email: '', password: '', role: 'staff' });
      loadTeam();
    } catch (err) {
      toast.error(err.message || 'Could not create account.');
    } finally {
      setCreatingUser(false);
    }
  };

  const registerUrl = statsData?.campaign?.publicRegisterUrl || getPublicRegisterUrl();
  const probSum = settingsForm
    ? settingsForm.probabilities.reduce((acc, p) => acc + Number(p.probability || 0), 0)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-cream-100">
      {/* Top Bar */}
      <header className="bg-espresso-950 text-cream-50 border-b border-espresso-800 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link to="/">
              <NexoraLogo variant="light" size="sm" showSubtitle />
            </Link>
            <span className="hidden md:inline-block px-2.5 py-0.5 rounded-full bg-gold-500/15 border border-gold-300/35 text-gold-200 text-[10px] font-semibold uppercase tracking-[0.2em]">
              Admin Suite
            </span>
          </div>

          <div className="flex items-center gap-2">
            <InstallAppButton variant="pill-light" label="App" />
            <button
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold-500/20 hover:bg-gold-500/30 border border-gold-300/40 text-gold-200 text-xs font-semibold transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table QR</span>
            </button>
            <Link
              to="/verify"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-50/10 hover:bg-cream-50/20 text-xs font-medium transition"
            >
              <TicketCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">Verify Coupon</span>
            </Link>
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cream-100/25 hover:bg-cream-50/10 text-xs font-medium transition"
              title={`Sign out (${user?.email})`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-espresso-800/80">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-3 text-xs sm:text-sm font-medium border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-gold-400 text-gold-200'
                    : 'border-transparent text-cream-300/75 hover:text-cream-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {/* ================= OVERVIEW TAB ================= */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-espresso-900">
                  Campaign Dashboard
                </h1>
                <p className="text-sm text-espresso-600 mt-1">
                  Real-time registrations, spin rewards, coupons, and API sync health.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={loadStats}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-cream-300 bg-cream-50 hover:bg-cream-200 text-xs font-semibold text-espresso-800 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${statsLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-espresso-900 hover:bg-espresso-800 text-xs font-semibold text-cream-50 transition"
                >
                  <Download className="w-3.5 h-3.5 text-gold-300" />
                  Export CSV
                </button>
              </div>
            </div>

            {statsLoading && !statsData ? (
              <LoadingSpinner label="Loading analytics..." />
            ) : statsData ? (
              <>
                {/* KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                  {[
                    { label: 'Total Customers', value: statsData.stats.totalCustomers, icon: Users, color: 'text-espresso-900' },
                    { label: 'Total Spins', value: statsData.stats.totalSpins, icon: RotateCw, color: 'text-caramel-700' },
                    { label: 'Coupons Generated', value: statsData.stats.totalCouponsGenerated, icon: Ticket, color: 'text-espresso-800' },
                    { label: 'Redeemed', value: statsData.stats.redeemedCoupons, icon: CheckCircle2, color: 'text-emerald-700' },
                    { label: 'Unredeemed Active', value: statsData.stats.unredeemedCoupons, icon: Clock, color: 'text-amber-700' },
                    { label: 'Sheets Synced', value: statsData.stats.sheetsSummary.SYNCED || 0, icon: FileSpreadsheet, color: 'text-sky-700' },
                  ].map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                      <div
                        key={kpi.label}
                        className="bg-cream-50 border border-cream-300 rounded-2xl p-4 sm:p-5 shadow-soft"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Icon className={`w-4 h-4 ${kpi.color}`} />
                        </div>
                        <p className="font-serif text-3xl font-bold text-espresso-950">{kpi.value}</p>
                        <p className="text-[11px] uppercase tracking-wider text-espresso-600 font-semibold mt-1">
                          {kpi.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Distribution + Integrations */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Discount Distribution Chart */}
                  <div className="lg:col-span-7 bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="font-serif text-xl font-semibold text-espresso-900">
                          Discount Distribution
                        </h2>
                        <p className="text-xs text-espresso-600">
                          Max discount strictly locked at 10% OFF
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-3 py-1 rounded-full border ${
                          statsData.campaign.enabled
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {statsData.campaign.enabled ? 'Campaign Live' : 'Campaign Paused'}
                      </span>
                    </div>

                    <div className="space-y-3.5">
                      {(() => {
                        const maxCount = Math.max(
                          1,
                          ...statsData.stats.discountDistribution.map((d) => d.count)
                        );
                        const totalSpins = Math.max(1, statsData.stats.totalSpins);
                        return statsData.stats.discountDistribution.map((item) => {
                          const pct = ((item.count / totalSpins) * 100).toFixed(1);
                          const width = Math.round((item.count / maxCount) * 100);
                          return (
                            <div key={item.discount} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-espresso-900">
                                  {item.discount}% OFF
                                </span>
                                <span className="text-espresso-600">
                                  {item.count} spins ({statsData.stats.totalSpins > 0 ? pct : '0.0'}%)
                                </span>
                              </div>
                              <div className="h-3 rounded-full bg-cream-200 overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-700"
                                  style={{
                                    width: `${item.count > 0 ? Math.max(4, width) : 0}%`,
                                    background:
                                      item.discount === 10
                                        ? 'linear-gradient(90deg,#C9A227,#E8D284)'
                                        : item.discount === 0
                                        ? '#8B7364'
                                        : 'linear-gradient(90deg,#2D1D14,#C68B59)',
                                  }}
                                />
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Integration Status Panel */}
                  <div className="lg:col-span-5 bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft flex flex-col justify-between gap-4">
                    <div className="space-y-4">
                      <h2 className="font-serif text-xl font-semibold text-espresso-900">
                        Integrations Status
                      </h2>

                      <div className="p-4 rounded-2xl bg-white border border-cream-300 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-espresso-900">
                            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                            Google Sheets API
                          </span>
                          <StatusBadge
                            status={statsData.integrations.googleSheets.configured ? 'SYNCED' : 'NOT_CONFIGURED'}
                          />
                        </div>
                        <p className="text-xs text-espresso-600">
                          Synced: <b>{statsData.stats.sheetsSummary.SYNCED || 0}</b> • Pending:{' '}
                          <b>{statsData.stats.sheetsSummary.PENDING || 0}</b> • Failed:{' '}
                          <b>{statsData.stats.sheetsSummary.FAILED || 0}</b>
                        </p>
                        <button
                          onClick={handleSyncAllSheets}
                          disabled={syncingAll}
                          className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-caramel-700 hover:text-espresso-900 transition"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                          {syncingAll ? 'Syncing pending rows...' : 'Sync Pending Rows Now'}
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl bg-white border border-cream-300 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-sm font-semibold text-espresso-900">
                            <MessageCircle className="w-4 h-4 text-emerald-600" />
                            WhatsApp Cloud API
                          </span>
                          <StatusBadge
                            status={statsData.integrations.whatsapp.configured ? 'ACTIVE' : 'NOT_CONFIGURED'}
                          />
                        </div>
                        <p className="text-xs text-espresso-600">
                          Sent/Delivered:{' '}
                          <b>
                            {(statsData.stats.whatsappSummary.SENT || 0) +
                              (statsData.stats.whatsappSummary.DELIVERED || 0) +
                              (statsData.stats.whatsappSummary.READ || 0)}
                          </b>{' '}
                          • Failed: <b>{statsData.stats.whatsappSummary.FAILED || 0}</b> • Dev Mode:{' '}
                          <b>{statsData.stats.whatsappSummary.NOT_CONFIGURED || 0}</b>
                        </p>
                        <p className="text-[11px] text-espresso-500">
                          Template: <code>{statsData.integrations.whatsapp.templateName}</code>
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setQrOpen(true)}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-xs font-semibold transition"
                    >
                      <QrCode className="w-4 h-4 text-gold-300" />
                      Open Printable Table-Tent QR Code
                    </button>
                  </div>
                </div>

                {/* Recent Registrations */}
                <div className="bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-xl font-semibold text-espresso-900">
                      Recent Registrations
                    </h2>
                    <button
                      onClick={() => setTab('customers')}
                      className="text-xs font-semibold text-caramel-700 hover:text-espresso-900"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead>
                        <tr className="border-b border-cream-300 text-[11px] uppercase tracking-wider text-espresso-600">
                          <th className="py-2.5 pr-4">ID</th>
                          <th className="py-2.5 pr-4">Guest</th>
                          <th className="py-2.5 pr-4">Mobile</th>
                          <th className="py-2.5 pr-4">Reward</th>
                          <th className="py-2.5 pr-4">Coupon</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 pr-4">Sheets</th>
                          <th className="py-2.5">WhatsApp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-200">
                        {statsData.stats.recentRegistrations.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-espresso-500 text-xs">
                              No customer registrations yet. Share your table-tent QR code to get started!
                            </td>
                          </tr>
                        ) : (
                          statsData.stats.recentRegistrations.map((c) => (
                            <tr key={c._id} className="hover:bg-cream-100/70">
                              <td className="py-3 pr-4 font-mono text-xs text-espresso-600">{c.customerId}</td>
                              <td className="py-3 pr-4 font-medium text-espresso-900">{c.fullName}</td>
                              <td className="py-3 pr-4 font-mono text-xs text-espresso-700">{c.mobileNumber}</td>
                              <td className="py-3 pr-4 font-semibold text-espresso-900">
                                {c.winningDiscount !== null && c.winningDiscount !== undefined
                                  ? `${c.winningDiscount}%`
                                  : 'Pending'}
                              </td>
                              <td className="py-3 pr-4 font-mono text-xs">{c.couponCode || '—'}</td>
                              <td className="py-3 pr-4"><StatusBadge status={c.couponStatus} /></td>
                              <td className="py-3 pr-4"><StatusBadge status={c.sheetsSyncStatus} /></td>
                              <td className="py-3"><StatusBadge status={c.whatsappStatus} /></td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* ================= CUSTOMERS TAB ================= */}
        {tab === 'customers' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-espresso-900">
                  Customer Records
                </h1>
                <p className="text-sm text-espresso-600">
                  {pagination.total} total matching record(s)
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSyncAllSheets}
                  disabled={syncingAll}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-cream-300 bg-cream-50 hover:bg-cream-200 text-xs font-semibold text-espresso-800"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
                  Sync Sheets
                </button>
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-espresso-900 hover:bg-espresso-800 text-xs font-semibold text-cream-50"
                >
                  <Download className="w-3.5 h-3.5 text-gold-300" />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-cream-50 border border-cream-300 rounded-3xl p-4 sm:p-5 shadow-soft grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <div className="lg:col-span-2 relative">
                <Search className="w-4 h-4 text-caramel-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search name, mobile, coupon or ID..."
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white border border-cream-300 text-sm focus:outline-none focus:border-caramel-500"
                />
              </div>

              <select
                value={filters.discount}
                onChange={(e) => setFilters((f) => ({ ...f, discount: e.target.value, page: 1 }))}
                className="px-3 py-2.5 rounded-xl bg-white border border-cream-300 text-sm focus:outline-none focus:border-caramel-500"
              >
                <option value="ALL">All Discounts</option>
                {[0, 2, 3, 5, 7, 10].map((d) => (
                  <option key={d} value={d}>{d}% OFF</option>
                ))}
              </select>

              <select
                value={filters.couponStatus}
                onChange={(e) => setFilters((f) => ({ ...f, couponStatus: e.target.value, page: 1 }))}
                className="px-3 py-2.5 rounded-xl bg-white border border-cream-300 text-sm focus:outline-none focus:border-caramel-500"
              >
                <option value="ALL">All Coupon Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="REDEEMED">Redeemed</option>
                <option value="EXPIRED">Expired</option>
                <option value="NO_DISCOUNT">0% (No Offer)</option>
                <option value="PENDING_SPIN">Unspun</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))}
                className="px-3 py-2.5 rounded-xl bg-white border border-cream-300 text-xs focus:outline-none focus:border-caramel-500"
                title="From date"
              />

              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))}
                className="px-3 py-2.5 rounded-xl bg-white border border-cream-300 text-xs focus:outline-none focus:border-caramel-500"
                title="To date"
              />
            </div>

            {/* Table */}
            <div className="bg-cream-50 border border-cream-300 rounded-3xl shadow-soft overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-cream-200/70">
                    <tr className="text-[11px] uppercase tracking-wider text-espresso-700">
                      <th className="py-3 px-4">ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Mobile</th>
                      <th className="py-3 px-4">Registered</th>
                      <th className="py-3 px-4">Discount</th>
                      <th className="py-3 px-4">Coupon</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Sheets</th>
                      <th className="py-3 px-4">WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-200">
                    {custLoading ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center">
                          <LoadingSpinner label="Fetching customer records..." />
                        </td>
                      </tr>
                    ) : customers.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-sm text-espresso-500">
                          No matching customers found.
                        </td>
                      </tr>
                    ) : (
                      customers.map((c) => (
                        <tr
                          key={c._id}
                          onClick={() => setSelectedCustomer(c)}
                          className="hover:bg-cream-100 cursor-pointer transition"
                        >
                          <td className="py-3 px-4 font-mono text-xs text-espresso-600">{c.customerId}</td>
                          <td className="py-3 px-4 font-medium text-espresso-900">{c.fullName}</td>
                          <td className="py-3 px-4 font-mono text-xs">{c.mobileNumber}</td>
                          <td className="py-3 px-4 text-xs text-espresso-600 whitespace-nowrap">
                            {formatShortDate(c.createdAt)}
                          </td>
                          <td className="py-3 px-4 font-semibold">
                            {c.winningDiscount !== null && c.winningDiscount !== undefined
                              ? `${c.winningDiscount}%`
                              : '—'}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs">{c.couponCode || '—'}</td>
                          <td className="py-3 px-4"><StatusBadge status={c.couponStatus} /></td>
                          <td className="py-3 px-4"><StatusBadge status={c.sheetsSyncStatus} /></td>
                          <td className="py-3 px-4"><StatusBadge status={c.whatsappStatus} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between px-5 py-3.5 border-t border-cream-200 text-xs text-espresso-700">
                  <span>
                    Page <b>{pagination.page}</b> of <b>{pagination.totalPages}</b>
                  </span>
                  <div className="flex gap-2">
                    <button
                      disabled={pagination.page <= 1}
                      onClick={() => setFilters((f) => ({ ...f, page: Math.max(1, f.page - 1) }))}
                      className="px-3 py-1.5 rounded-full border border-cream-300 bg-white disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                      className="px-3 py-1.5 rounded-full border border-cream-300 bg-white disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SETTINGS TAB ================= */}
        {tab === 'settings' && (
          <div className="max-w-3xl">
            <h1 className="font-serif text-3xl font-semibold text-espresso-900">
              Campaign Settings
            </h1>
            <p className="text-sm text-espresso-600 mt-1 mb-6">
              Control wheel probabilities (capped strictly at 10% max), coupon expiry, and redemption terms.
            </p>

            {!settingsForm ? (
              <LoadingSpinner label="Loading settings..." />
            ) : (
              <form
                onSubmit={handleSaveSettings}
                className="bg-cream-50 border border-cream-300 rounded-3xl p-6 sm:p-8 shadow-soft space-y-6"
              >
                {/* Campaign Toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-cream-300">
                  <div>
                    <p className="font-semibold text-espresso-900 text-sm">Enable Spin & Win Campaign</p>
                    <p className="text-xs text-espresso-600">
                      Turn off to pause new registrations and spins immediately.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSettingsForm((s) => ({ ...s, campaignEnabled: !s.campaignEnabled }))
                    }
                    className={`w-14 h-8 rounded-full p-1 transition ${
                      settingsForm.campaignEnabled ? 'bg-emerald-600' : 'bg-stone-300'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full bg-white shadow transition-transform ${
                        settingsForm.campaignEnabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Probabilities */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="font-serif text-lg font-semibold text-espresso-900">
                      Reward Probabilities (Max 10% Hard Lock)
                    </h2>
                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full ${
                        Math.abs(probSum - 100) <= 0.01
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border border-rose-200'
                      }`}
                    >
                      Total: {probSum.toFixed(1)}% / 100%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {settingsForm.probabilities.map((seg, idx) => (
                      <div key={seg.discount} className="p-3.5 rounded-2xl bg-white border border-cream-300">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-serif font-bold text-espresso-950 text-lg">
                            {seg.discount}%
                          </span>
                          <span className="text-[10px] uppercase tracking-wider text-caramel-700 font-semibold">
                            OFF
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={seg.probability}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setSettingsForm((s) => {
                                const next = [...s.probabilities];
                                next[idx] = { ...next[idx], probability: val };
                                return { ...s, probabilities: next };
                              });
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm font-semibold focus:outline-none focus:border-caramel-500"
                          />
                          <span className="text-sm font-semibold text-espresso-600">%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Expiry & Min Purchase */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                      Coupon Expiry (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={settingsForm.couponExpiryDays}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, couponExpiryDays: e.target.value }))
                      }
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm focus:outline-none focus:border-caramel-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                      Minimum Purchase (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50000"
                      value={settingsForm.minPurchaseAmount}
                      onChange={(e) =>
                        setSettingsForm((s) => ({ ...s, minPurchaseAmount: e.target.value }))
                      }
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm focus:outline-none focus:border-caramel-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                    Coupon Redemption Rules
                  </label>
                  <textarea
                    rows={4}
                    value={settingsForm.redemptionRules}
                    onChange={(e) =>
                      setSettingsForm((s) => ({ ...s, redemptionRules: e.target.value }))
                    }
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm focus:outline-none focus:border-caramel-500"
                  />
                </div>

                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    For business safety, maximum discount is hard-locked at <b>10%</b> in the backend schema and reward engine.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-cream-50 font-semibold text-sm transition"
                >
                  <Save className="w-4 h-4 text-gold-300" />
                  {savingSettings ? 'Saving Settings...' : 'Save Campaign Settings'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* ================= TEAM TAB ================= */}
        {tab === 'team' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft">
              <h2 className="font-serif text-2xl font-semibold text-espresso-900 mb-4">
                Staff & Admin Accounts
              </h2>
              <div className="divide-y divide-cream-200">
                {team.map((member) => (
                  <div key={member._id} className="py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-espresso-900 text-sm">{member.name}</p>
                      <p className="text-xs text-espresso-600">{member.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-espresso-900 text-gold-200">
                        {member.role}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleCreateUser}
              className="lg:col-span-5 bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft space-y-4 h-fit"
            >
              <h2 className="font-serif text-xl font-semibold text-espresso-900">
                Add Team Member
              </h2>
              <p className="text-xs text-espresso-600">
                Staff accounts can only verify & redeem coupons at <code>/verify</code>.
              </p>
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newUser.name}
                onChange={(e) => setNewUser((u) => ({ ...u, name: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email Address"
                value={newUser.email}
                onChange={(e) => setNewUser((u) => ({ ...u, email: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="Temporary Password (min 8 chars)"
                value={newUser.password}
                onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm"
              />
              <select
                value={newUser.role}
                onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm"
              >
                <option value="staff">Barista Staff (Redemption Only)</option>
                <option value="admin">Administrator (Full Access)</option>
              </select>
              <button
                type="submit"
                disabled={creatingUser}
                className="w-full py-3 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold"
              >
                {creatingUser ? 'Creating...' : 'Create Account'}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* Customer Detail Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-espresso-950/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-cream-50 h-full overflow-y-auto p-6 shadow-luxe border-l border-cream-300 flex flex-col">
            <div className="flex items-start justify-between pb-4 border-b border-cream-300">
              <div>
                <p className="font-mono text-xs text-caramel-700 font-semibold">
                  {selectedCustomer.customerId}
                </p>
                <h2 className="font-serif text-2xl font-semibold text-espresso-900">
                  {selectedCustomer.fullName}
                </h2>
                <p className="text-sm text-espresso-600 font-mono">
                  +91 {selectedCustomer.mobileNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-2 rounded-full hover:bg-cream-200 text-espresso-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-5 space-y-4 text-sm flex-1">
              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-white border border-cream-300">
                <div>
                  <p className="text-[11px] uppercase text-espresso-500">Discount</p>
                  <p className="font-serif text-2xl font-bold text-espresso-950">
                    {selectedCustomer.winningDiscount !== null ? `${selectedCustomer.winningDiscount}%` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-espresso-500">Coupon Code</p>
                  <p className="font-mono font-bold text-espresso-950 mt-1">
                    {selectedCustomer.couponCode || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-espresso-500">Coupon Status</p>
                  <div className="mt-1"><StatusBadge status={selectedCustomer.couponStatus} /></div>
                </div>
                <div>
                  <p className="text-[11px] uppercase text-espresso-500">WA Consent</p>
                  <p className="font-semibold mt-1">
                    {selectedCustomer.whatsappConsent ? 'Opted In' : 'No'}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs text-espresso-700 p-4 rounded-2xl bg-white border border-cream-300">
                <p><b>Date of Birth:</b> {formatShortDate(selectedCustomer.dateOfBirth)}</p>
                <p><b>Registered:</b> {formatDateTime(selectedCustomer.createdAt)}</p>
                <p><b>Spun At:</b> {formatDateTime(selectedCustomer.spunAt)}</p>
                <p><b>Expiry:</b> {formatShortDate(selectedCustomer.couponExpiry)}</p>
                {selectedCustomer.redeemedAt && (
                  <p>
                    <b>Redeemed:</b> {formatDateTime(selectedCustomer.redeemedAt)} ({selectedCustomer.redeemedBy || 'staff'})
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-white border border-cream-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-espresso-800">Google Sheets Sync</span>
                  <StatusBadge status={selectedCustomer.sheetsSyncStatus} />
                </div>
                {selectedCustomer.sheetsLastError && (
                  <p className="text-[11px] text-rose-700 break-words">{selectedCustomer.sheetsLastError}</p>
                )}
                <button
                  disabled={drawerBusy}
                  onClick={() => handleRetrySheet(selectedCustomer._id)}
                  className="text-xs font-semibold text-caramel-700 hover:underline"
                >
                  Retry Google Sheets Sync
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-cream-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-espresso-800">WhatsApp Delivery</span>
                  <StatusBadge status={selectedCustomer.whatsappStatus} />
                </div>
                {selectedCustomer.whatsappLastError && (
                  <p className="text-[11px] text-rose-700 break-words">{selectedCustomer.whatsappLastError}</p>
                )}
                {selectedCustomer.whatsappConsent && selectedCustomer.winningDiscount > 0 && (
                  <button
                    disabled={drawerBusy}
                    onClick={() => handleRetryWhatsApp(selectedCustomer._id)}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Retry WhatsApp Send
                  </button>
                )}
              </div>

              {/* Coupon Status Controls */}
              {selectedCustomer.hasSpun && selectedCustomer.winningDiscount > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-espresso-600">
                    Manage Coupon Status
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      disabled={drawerBusy || selectedCustomer.couponStatus === 'REDEEMED'}
                      onClick={() => handleStatusUpdate(selectedCustomer._id, 'REDEEMED')}
                      className="py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-semibold"
                    >
                      Mark Redeemed
                    </button>
                    <button
                      disabled={drawerBusy || selectedCustomer.couponStatus === 'ACTIVE'}
                      onClick={() => handleStatusUpdate(selectedCustomer._id, 'ACTIVE')}
                      className="py-2.5 rounded-xl border border-cream-300 bg-white hover:bg-cream-200 disabled:opacity-40 text-espresso-800 text-xs font-semibold"
                    >
                      Restore Active
                    </button>
                    <button
                      disabled={drawerBusy || selectedCustomer.couponStatus === 'CANCELLED'}
                      onClick={() => handleStatusUpdate(selectedCustomer._id, 'CANCELLED')}
                      className="col-span-2 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-40 text-rose-800 text-xs font-semibold"
                    >
                      Cancel Coupon
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <QrCodeModal open={qrOpen} onClose={() => setQrOpen(false)} url={registerUrl} />
    </div>
  );
}
