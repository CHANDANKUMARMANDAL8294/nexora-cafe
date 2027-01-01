import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  LayoutDashboard,
  LogOut,
  TicketCheck,
  Calendar,
  User,
  IndianRupee,
  Camera,
  Calculator,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../components/NexoraLogo';
import { StatusBadge } from '../components/StatusBadge';
import { QrScannerModal } from '../components/QrScannerModal';
import { InstallAppButton } from '../components/InstallAppButton';
import { useAdmin } from '../context/AdminContext';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/utils';

export function VerifyCouponPage() {
  const { user, logout } = useAdmin();
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [billAmount, setBillAmount] = useState('');

  const verifyCodeValue = async (rawCode) => {
    const trimmed = String(rawCode || '').trim().toUpperCase();
    if (!trimmed) {
      toast.error('Please enter a coupon code.');
      return;
    }

    setCode(trimmed);
    setChecking(true);
    setResult(null);
    setErrorMsg('');
    setBillAmount('');
    try {
      const res = await api.verifyCoupon(trimmed);
      setResult({ ...res.coupon, message: res.message });
    } catch (err) {
      setErrorMsg(err.message || 'Coupon verification failed.');
    } finally {
      setChecking(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    await verifyCodeValue(code);
  };

  const handleQrScanned = async (scannedText) => {
    setScannerOpen(false);
    // Extract NEXORA-XXXXX even if QR encodes a full URL or extra text
    const match = scannedText.match(/NEXORA-[A-Z0-9]{4,10}/i);
    const extracted = match ? match[0].toUpperCase() : scannedText.trim().toUpperCase();
    toast.success(`QR scanned: ${extracted}`);
    await verifyCodeValue(extracted);
  };

  const handleRedeem = async () => {
    if (!result?.couponCode || !result?.canRedeem) return;

    const numericBill = billAmount.trim() === '' ? null : Number(billAmount);
    if (numericBill !== null && (!Number.isFinite(numericBill) || numericBill <= 0)) {
      toast.error('Please enter a valid positive bill amount.');
      return;
    }

    setRedeeming(true);
    try {
      const res = await api.redeemCoupon(result.couponCode, numericBill);
      setResult({ ...res.coupon, message: res.message });
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || 'Redemption failed.');
      if (err.data?.coupon) {
        setResult({ ...err.data.coupon, message: err.message });
      }
    } finally {
      setRedeeming(false);
    }
  };

  const reset = () => {
    setCode('');
    setResult(null);
    setErrorMsg('');
    setBillAmount('');
  };

  const parsedBill = billAmount.trim() === '' ? 0 : Math.max(0, Number(billAmount) || 0);
  const minRequired = result?.minPurchaseAmount || 0;
  const discountPct = result?.winningDiscount || 0;
  const meetsMinimum = minRequired <= 0 || parsedBill >= minRequired;
  const calcDiscountAmt = parsedBill > 0 ? Math.round(((parsedBill * discountPct) / 100) * 100) / 100 : 0;
  const calcFinalAmt = parsedBill > 0 ? Math.round((parsedBill - calcDiscountAmt) * 100) / 100 : 0;
  const fmtINR = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val || 0);

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <header className="bg-espresso-950 text-cream-50 border-b border-espresso-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/">
            <NexoraLogo variant="light" size="sm" showSubtitle />
          </Link>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <InstallAppButton variant="pill-light" label="App" />
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream-50/10 hover:bg-cream-50/20 text-xs font-medium transition"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-gold-300" />
                Dashboard
              </Link>
            )}
            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-cream-100/25 hover:bg-cream-50/10 text-xs font-medium transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-espresso-900 text-gold-300 text-[11px] font-semibold uppercase tracking-[0.2em]">
            <TicketCheck className="w-3.5 h-3.5" />
            Counter Verification Console
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso-900 mt-3">
            Verify & Redeem Coupon
          </h1>
          <p className="text-sm text-espresso-600 mt-1.5">
            Signed in as <span className="font-semibold text-espresso-900">{user?.name}</span> ({user?.role})
          </p>
        </div>

        <form
          onSubmit={handleVerify}
          className="bg-cream-50 border border-cream-300 rounded-3xl p-5 sm:p-6 shadow-soft"
        >
          <label htmlFor="coupon-input" className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-2">
            Scan Customer QR or Enter Coupon Code
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="coupon-input"
              type="text"
              placeholder="NEXORA-8X92K"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="flex-1 px-4 py-3.5 rounded-2xl bg-white border border-cream-300 font-mono text-base font-semibold tracking-widest text-espresso-950 uppercase placeholder:text-espresso-400/60 focus:outline-none focus:border-caramel-500 focus:ring-2 focus:ring-caramel-200"
            />
            <button
              type="submit"
              disabled={checking}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-cream-50 font-semibold text-sm transition"
            >
              <Search className="w-4 h-4 text-gold-300" />
              {checking ? 'Checking...' : 'Verify'}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-gold-500 via-gold-400 to-caramel-400 text-espresso-950 font-semibold text-sm shadow-soft hover:brightness-105 active:scale-[0.99] transition"
          >
            <Camera className="w-4 h-4" />
            Scan Customer QR with Camera
          </button>
        </form>

        {/* Error Box */}
        {errorMsg && (
          <div className="mt-6 bg-rose-50 border border-rose-200 rounded-3xl p-6 text-center shadow-sm">
            <XCircle className="w-10 h-10 text-rose-600 mx-auto mb-2" />
            <h2 className="font-serif text-xl font-semibold text-rose-900">Verification Failed</h2>
            <p className="text-sm text-rose-800 mt-1">{errorMsg}</p>
          </div>
        )}

        {/* Result Card */}
        {result && (
          <div
            className={`mt-6 rounded-3xl border shadow-luxe overflow-hidden ${
              result.canRedeem
                ? 'bg-emerald-50/60 border-emerald-300'
                : result.state === 'REDEEMED'
                ? 'bg-cream-50 border-caramel-400'
                : 'bg-rose-50/60 border-rose-300'
            }`}
          >
            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5">
                  {result.canRedeem ? (
                    <CheckCircle2 className="w-7 h-7 text-emerald-700" />
                  ) : result.state === 'REDEEMED' ? (
                    <CheckCircle2 className="w-7 h-7 text-caramel-700" />
                  ) : (
                    <AlertTriangle className="w-7 h-7 text-rose-600" />
                  )}
                  <div>
                    <h2 className="font-serif text-2xl font-semibold text-espresso-900">
                      {result.couponCode}
                    </h2>
                    <p className="text-xs text-espresso-700">{result.message}</p>
                  </div>
                </div>
                <StatusBadge status={result.couponStatus} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/80 rounded-2xl p-4 border border-cream-300/70 text-sm">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500">Discount</p>
                  <p className="font-serif text-2xl font-bold text-espresso-950">
                    {result.winningDiscount}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1">
                    <User className="w-3 h-3" /> Guest
                  </p>
                  <p className="font-semibold text-espresso-900 mt-0.5">{result.customerName}</p>
                  <p className="text-[11px] text-espresso-500">{result.mobileMasked}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Expiry
                  </p>
                  <p className="font-semibold text-espresso-900 mt-0.5">
                    {result.couponExpiryFormatted || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500 flex items-center gap-1">
                    <IndianRupee className="w-3 h-3" /> Min Order
                  </p>
                  <p className="font-semibold text-espresso-900 mt-0.5">
                    {result.minPurchaseAmount > 0 ? `₹${result.minPurchaseAmount}` : 'None'}
                  </p>
                </div>
              </div>

              {/* Live Bill & Discount Calculator — Best Counter Position */}
              {result.canRedeem && (
                <div className="mt-4 rounded-2xl bg-white border border-caramel-300/80 p-4 sm:p-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-espresso-900 text-gold-300 flex items-center justify-center">
                        <Calculator className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-semibold text-espresso-900 leading-tight">
                          Bill Discount Calculator
                        </h3>
                        <p className="text-[11px] text-espresso-500">
                          Enter total bill to verify final payable amount
                        </p>
                      </div>
                    </div>
                    {parsedBill > 0 && (
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                          meetsMinimum
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {meetsMinimum
                          ? 'Eligible for Discount'
                          : `Add ${fmtINR(minRequired - parsedBill)} more`}
                      </span>
                    )}
                  </div>

                  {/* Quick-tap preset amounts */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {[300, 500, 750, 1000, 1500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setBillAmount(String(amt))}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                          Number(billAmount) === amt
                            ? 'bg-espresso-900 text-gold-200 border-espresso-900'
                            : 'bg-cream-100 text-espresso-700 border-cream-300 hover:bg-cream-200'
                        }`}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>

                  {/* Total Bill Input */}
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-caramel-700">
                      ₹
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      placeholder="Enter Total Bill Amount (e.g. 500)"
                      value={billAmount}
                      onChange={(e) => setBillAmount(e.target.value)}
                      className="w-full pl-9 pr-4 py-3 rounded-xl bg-cream-50 border border-cream-300 text-base font-semibold text-espresso-950 placeholder:text-espresso-400/70 placeholder:font-normal focus:outline-none focus:border-caramel-500 focus:ring-2 focus:ring-caramel-200"
                    />
                  </div>

                  {/* Live Breakdown */}
                  <div className="mt-3.5 rounded-xl bg-cream-100/90 border border-cream-200 p-3.5 space-y-2 text-sm">
                    <div className="flex items-center justify-between text-espresso-700">
                      <span>Total Bill Amount</span>
                      <span className="font-semibold text-espresso-900">{fmtINR(parsedBill)}</span>
                    </div>
                    <div className="flex items-center justify-between text-emerald-700">
                      <span>Coupon Discount ({discountPct}% OFF)</span>
                      <span className="font-semibold">− {fmtINR(calcDiscountAmt)}</span>
                    </div>
                    <div className="pt-2 border-t border-dashed border-caramel-300 flex items-center justify-between">
                      <span className="font-serif text-base font-semibold text-espresso-900">
                        Final Payable Amount
                      </span>
                      <span className="font-serif text-2xl font-bold text-espresso-950">
                        {fmtINR(calcFinalAmt)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Saved Bill Record after redemption */}
              {result.couponStatus === 'REDEEMED' && result.redeemedBillAmount !== null && (
                <div className="mt-4 rounded-2xl bg-white/90 border border-caramel-300/80 p-4 text-sm space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-caramel-700">
                    Recorded Bill Summary
                  </p>
                  <div className="flex justify-between text-espresso-700">
                    <span>Total Bill</span>
                    <span className="font-semibold">{fmtINR(result.redeemedBillAmount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({result.winningDiscount}%)</span>
                    <span className="font-semibold">− {fmtINR(result.redeemedDiscountAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-cream-200 font-bold text-espresso-950">
                    <span>Paid by Guest</span>
                    <span>{fmtINR(result.redeemedFinalAmount)}</span>
                  </div>
                </div>
              )}

              {result.redeemedAt && (
                <p className="text-xs text-espresso-700 mt-3">
                  Redeemed on <span className="font-semibold">{formatDateTime(result.redeemedAt)}</span>
                  {result.redeemedBy ? ` by ${result.redeemedBy}` : ''}.
                </p>
              )}

              <div className="mt-5 flex flex-col sm:flex-row gap-3">
                {result.canRedeem && (
                  <button
                    onClick={handleRedeem}
                    disabled={redeeming || (parsedBill > 0 && !meetsMinimum)}
                    className="flex-1 py-3.5 px-6 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition shadow-soft"
                  >
                    {redeeming
                      ? 'Redeeming...'
                      : parsedBill > 0 && meetsMinimum
                      ? `Confirm & Redeem (Collect ${fmtINR(calcFinalAmt)})`
                      : `Confirm & Mark Redeemed (${result.winningDiscount}% OFF)`}
                  </button>
                )}
                <button
                  onClick={reset}
                  className="py-3.5 px-6 rounded-full border border-cream-300 bg-white hover:bg-cream-200 text-espresso-800 font-semibold text-sm transition"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    reset();
                    setScannerOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-3.5 px-6 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 font-semibold text-sm transition"
                >
                  <Camera className="w-4 h-4 text-gold-300" />
                  Scan Next QR
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScanSuccess={handleQrScanned}
      />
    </div>
  );
}
