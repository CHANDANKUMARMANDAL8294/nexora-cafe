import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  Copy,
  MessageCircle,
  Ticket,
  Sparkles,
  Coffee,
  CheckCircle2,
  Clock,
  Info,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { useCustomer } from '../context/CustomerContext';
import { buildWhatsAppShareUrl } from '../lib/utils';

export function ResultPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { customer, campaign, loading } = useCustomer();

  useEffect(() => {
    if (loading) return;
    if (!customer) {
      navigate('/register', { replace: true });
      return;
    }
    if (!customer.hasSpun) {
      navigate('/spin', { replace: true });
    }
  }, [loading, customer, navigate]);

  if (loading || !customer || !customer.hasSpun) {
    return <LoadingSpinner fullScreen label="Revealing your reward..." />;
  }

  const discount = customer.winningDiscount ?? 0;
  const isWinner = discount > 0;
  const isFresh = Boolean(location.state?.freshSpin);
  const waShareUrl = buildWhatsAppShareUrl(customer, campaign?.cafeWhatsAppNumber);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(customer.couponCode);
      toast.success('Coupon code copied!');
    } catch {
      toast.error('Please select and copy the code manually.');
    }
  };

  const whatsappNote = () => {
    if (!customer.whatsappConsent) {
      return {
        tone: 'text-espresso-600 bg-cream-200/70 border-cream-300',
        text: 'WhatsApp promotional updates were not opted in — save or screenshot your coupon code below!',
      };
    }
    if (!isWinner) {
      return null;
    }
    if (customer.whatsappStatus === 'SENT' || customer.whatsappStatus === 'DELIVERED' || customer.whatsappStatus === 'READ') {
      return {
        tone: 'text-emerald-900 bg-emerald-50 border-emerald-200',
        text: `Your coupon has been sent to +91 ${customer.mobileNumber} via official WhatsApp Business API.`,
      };
    }
    if (customer.whatsappStatus === 'NOT_CONFIGURED') {
      return {
        tone: 'text-amber-900 bg-amber-50 border-amber-200',
        text: 'WhatsApp automation is in development mode (API credentials pending). Please save, copy, or share your coupon code below.',
      };
    }
    if (customer.whatsappStatus === 'FAILED') {
      return {
        tone: 'text-rose-900 bg-rose-50 border-rose-200',
        text: 'Could not deliver the WhatsApp message automatically. Your coupon is 100% valid — copy or share it below!',
      };
    }
    return {
      tone: 'text-sky-900 bg-sky-50 border-sky-200',
      text: 'Your WhatsApp message is queued. You can also copy or save your coupon code directly.',
    };
  };

  const waBanner = whatsappNote();

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <CelebrationOverlay trigger={isWinner && isFresh} />
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-lg bg-cream-50 border border-cream-300 rounded-[2rem] shadow-luxe overflow-hidden"
        >
          {/* Rich Header Banner */}
          <div
            className={`px-6 sm:px-8 pt-9 pb-8 text-center relative ${
              isWinner
                ? 'bg-gradient-to-b from-espresso-950 via-espresso-900 to-espresso-800 text-cream-50'
                : 'bg-espresso-900 text-cream-50'
            }`}
          >
            <div className="w-14 h-14 mx-auto rounded-full bg-gold-500/20 border border-gold-300/50 flex items-center justify-center mb-4">
              {isWinner ? (
                <Sparkles className="w-7 h-7 text-gold-300" />
              ) : (
                <Coffee className="w-7 h-7 text-caramel-300" />
              )}
            </div>

            <p className="text-xs uppercase tracking-[0.26em] text-gold-300 font-semibold">
              {isWinner ? 'Congratulations!' : 'Thank You for Playing'}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1.5">
              {isWinner ? `${customer.fullName.split(' ')[0]}, You Won!` : `Good Try, ${customer.fullName.split(' ')[0]}!`}
            </h1>

            <div className="mt-5 flex items-stretch justify-center gap-3.5 sm:gap-5 flex-wrap">
              <div className="flex flex-col items-center justify-center px-6 sm:px-7 py-4 rounded-3xl bg-cream-50/10 border border-gold-300/35 backdrop-blur-sm min-w-[140px]">
                <span className="font-serif text-5xl sm:text-6xl font-bold gold-shimmer-text leading-none">
                  {discount}%
                </span>
                <span className="text-[11px] uppercase tracking-[0.24em] text-cream-200 mt-2 font-semibold">
                  {isWinner ? 'Discount Unlocked' : 'Better Luck Next Time'}
                </span>
              </div>

              {customer.couponCode && (
                <div className="flex flex-col items-center justify-center p-3 rounded-3xl bg-white border-2 border-gold-300/80 shadow-soft">
                  <QRCodeSVG
                    value={customer.couponCode}
                    size={96}
                    level="M"
                    fgColor="#1E130D"
                    bgColor="#FFFFFF"
                  />
                  <span className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-espresso-800">
                    {isWinner ? 'Scan to Redeem' : 'Ref Code QR'}
                  </span>
                </div>
              )}
            </div>

            <p className="text-sm text-cream-300/90 mt-4 max-w-sm mx-auto leading-relaxed">
              {isWinner
                ? `Show your exclusive coupon code at NEXORA CAFE to enjoy ${discount}% OFF on your visit.`
                : 'No discount this time — but our finest single-origin brews and warm hospitality are always waiting for you!'}
            </p>
          </div>

          {/* Coupon Card Body */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="rounded-2xl bg-white border-2 border-dashed border-caramel-400/80 p-5 text-center">
              <p className="text-[11px] uppercase tracking-[0.22em] text-caramel-700 font-semibold">
                {isWinner ? 'Your Exclusive Coupon Code' : 'Your Spin Reference Code'}
              </p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-espresso-950 tracking-[0.14em] mt-1.5 select-all">
                {customer.couponCode}
              </p>
              {isWinner && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-espresso-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-caramel-600" />
                    Valid until {customer.couponExpiryFormatted}
                  </span>
                  {customer.minPurchaseAmount > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      Min. order ₹{customer.minPurchaseAmount}
                    </span>
                  )}
                </div>
              )}
            </div>

            {waBanner && (
              <div className={`p-3.5 rounded-2xl border text-xs leading-relaxed flex items-start gap-2.5 ${waBanner.tone}`}>
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{waBanner.text}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold transition"
              >
                <Copy className="w-4 h-4 text-gold-300" />
                Copy Code
              </button>

              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            </div>

            <Link
              to={`/coupon/${customer.couponCode}`}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full border border-cream-300 hover:bg-cream-200/70 text-espresso-800 text-sm font-semibold transition"
            >
              <Ticket className="w-4 h-4 text-caramel-700" />
              Open Full Coupon Pass
            </Link>
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
}
