import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Copy,
  MessageCircle,
  ArrowLeft,
  Calendar,
  User,
  IndianRupee,
  Printer,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { useCustomer } from '../context/CustomerContext';
import { api } from '../lib/api';
import { buildWhatsAppShareUrl } from '../lib/utils';

export function CouponPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { customer: sessionCustomer, campaign, loading: ctxLoading } = useCustomer();
  const [couponCustomer, setCouponCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ctxLoading) return;
    if (!sessionCustomer) {
      navigate('/register', { replace: true });
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await api.getCoupon(code || sessionCustomer.couponCode);
        if (!cancelled) setCouponCustomer(res.customer);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load coupon details.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ctxLoading, sessionCustomer, code, navigate]);

  if (ctxLoading || loading) {
    return <LoadingSpinner fullScreen label="Loading your coupon pass..." />;
  }

  if (error || !couponCustomer) {
    return (
      <div className="min-h-screen flex flex-col bg-cream-100">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-cream-50 border border-cream-300 rounded-3xl p-8 text-center shadow-soft">
            <h1 className="font-serif text-2xl text-espresso-900">Coupon Not Found</h1>
            <p className="text-sm text-espresso-600 mt-2">{error}</p>
            <Link
              to="/result"
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold"
            >
              Return to My Reward
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isWinner = (couponCustomer.winningDiscount ?? 0) > 0;
  const waUrl = buildWhatsAppShareUrl(couponCustomer, campaign?.cafeWhatsAppNumber);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(couponCustomer.couponCode);
      toast.success('Coupon code copied!');
    } catch {
      toast.error('Failed to copy code.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <Navbar />

      <main className="flex-1 max-w-xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex items-center justify-between mb-5 no-print">
          <Link
            to="/result"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-caramel-700 hover:text-espresso-900 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Result
          </Link>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-cream-300 hover:bg-cream-200 text-espresso-800 transition"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>

        {/* Premium Digital Pass */}
        <article className="bg-cream-50 rounded-[2rem] border border-cream-300 shadow-luxe overflow-hidden">
          <div className="bg-espresso-950 text-cream-50 px-6 sm:px-8 py-7 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-gold-300 font-semibold">
                NEXORA CAFE • Reward Pass
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold gold-shimmer-text mt-1">
                {couponCustomer.winningDiscount}% OFF
              </h1>
            </div>
            <StatusBadge status={couponCustomer.couponStatus} />
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-dashed border-caramel-300">
              {isWinner && (
                <div className="p-3 bg-white rounded-2xl border border-cream-300 shadow-sm shrink-0">
                  <QRCodeSVG
                    value={couponCustomer.couponCode}
                    size={112}
                    level="M"
                    fgColor="#1E130D"
                    bgColor="#FFFFFF"
                  />
                </div>
              )}

              <div className="text-center sm:text-left flex-1">
                <p className="text-[11px] uppercase tracking-[0.22em] text-caramel-700 font-semibold">
                  Coupon Code
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-bold text-espresso-950 tracking-widest mt-1 select-all">
                  {couponCustomer.couponCode}
                </p>
                <p className="text-xs text-espresso-600 mt-1.5">
                  Customer ID: <span className="font-semibold text-espresso-800">{couponCustomer.customerId}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-b border-cream-200 text-sm">
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-caramel-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500">Guest Name</p>
                  <p className="font-semibold text-espresso-900">{couponCustomer.fullName}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-caramel-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500">Valid Until</p>
                  <p className="font-semibold text-espresso-900">
                    {couponCustomer.couponExpiryFormatted || '—'}
                  </p>
                </div>
              </div>
              {isWinner && (
                <div className="flex items-start gap-2.5">
                  <IndianRupee className="w-4 h-4 text-caramel-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-espresso-500">Minimum Purchase</p>
                    <p className="font-semibold text-espresso-900">
                      {couponCustomer.minPurchaseAmount > 0
                        ? `₹${couponCustomer.minPurchaseAmount}`
                        : 'No minimum purchase'}
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-espresso-500">WhatsApp Delivery</p>
                  <div className="mt-0.5">
                    <StatusBadge status={couponCustomer.whatsappStatus} />
                  </div>
                </div>
              </div>
            </div>

            <div className="py-5">
              <h2 className="font-serif text-base font-semibold text-espresso-900 mb-2">
                Redemption Instructions
              </h2>
              <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-espresso-700 leading-relaxed">
                <li>Present this screen or coupon code at the NEXORA CAFE billing counter.</li>
                <li>Our barista will verify the code and apply your discount before payment.</li>
                <li>{couponCustomer.redemptionRules || 'Valid once per registered guest before expiry.'}</li>
              </ol>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 no-print">
              <button
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold transition"
              >
                <Copy className="w-4 h-4 text-gold-300" />
                Copy Coupon
              </button>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition"
              >
                <MessageCircle className="w-4 h-4" />
                Share on WhatsApp
              </a>
            </div>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
