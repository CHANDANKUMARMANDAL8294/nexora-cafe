import { useEffect, useState, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, RotateCw, Sparkles, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { saasApi } from '../../lib/saasApi';
import { SpinWheel } from '../../components/SpinWheel';
import { fireCafeConfetti } from '../../components/CelebrationOverlay';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export function CafeTenantSpinPage() {
  const { slug } = useParams();
  const tokenKey = `nexora_tenant_cust_${slug}`;
  const [cafe, setCafe] = useState(null);
  const [campaign, setCampaign] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [custToken, setCustToken] = useState(() => localStorage.getItem(tokenKey) || '');
  const [form, setForm] = useState({ fullName: '', mobileNumber: '', dateOfBirth: '', whatsappConsent: true });
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pendingCustomer, setPendingCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const doneRef = useRef(false);

  useEffect(() => {
    saasApi
      .getCafeStorefront(slug)
      .then((res) => {
        setCafe(res.cafe);
        setCampaign(res.campaign);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <LoadingSpinner fullScreen label="Loading spin wheel..." />;
  if (!cafe) return null;

  const segments = campaign?.segments?.length ? campaign.segments : [0, 2, 3, 5, 7, 10].map((d) => ({ discount: d, label: `${d}% OFF` }));

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await saasApi.registerCafeCustomer(slug, form);
      localStorage.setItem(tokenKey, res.token);
      setCustToken(res.token);
      setCustomer(res.customer);
      toast.success('Ready to spin!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSpin = async () => {
    if (isSpinning || !customer || customer.hasSpun) return;
    doneRef.current = false;
    try {
      const res = await saasApi.spinCafeCustomer(slug, custToken);
      const idx = Math.max(0, segments.findIndex((s) => s.discount === res.spinResult.discount));
      const slice = 360 / segments.length;
      const targetMod = ((360 - (idx * slice + slice / 2)) % 360 + 360) % 360;
      setPendingCustomer(res.customer);
      setIsSpinning(true);
      setRotation((prev) => prev + 6 * 360 + (((targetMod - (prev % 360)) + 360) % 360));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onStop = () => {
    if (doneRef.current || !pendingCustomer) return;
    doneRef.current = true;
    setIsSpinning(false);
    setCustomer(pendingCustomer);
    if ((pendingCustomer.winningDiscount || 0) > 0) fireCafeConfetti();
  };

  return (
    <div className="min-h-screen bg-espresso-950 text-cream-50 px-4 py-10 flex flex-col items-center">
      <div className="w-full max-w-lg mb-4">
        <Link to={`/cafe/${slug}`} className="inline-flex items-center gap-1.5 text-xs text-cream-300 hover:text-gold-300">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {cafe.name}
        </Link>
      </div>

      <div className="text-center max-w-md mb-6">
        <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.22em] text-gold-300 font-semibold">
          <Sparkles className="w-3.5 h-3.5" /> {cafe.name}
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold mt-1">Spin & Win</h1>
        <p className="text-xs text-cream-300 mt-1">Win up to {campaign?.maxDiscount || 10}% OFF on your order!</p>
      </div>

      {!customer ? (
        <form onSubmit={handleRegister} className="w-full max-w-[390px] bg-cream-50/95 text-espresso-900 border border-gold-300/35 rounded-[2rem] p-6 sm:p-7 shadow-luxe space-y-3.5">
          <div className="text-center mb-3">
            <h2 className="font-serif text-2xl font-semibold text-espresso-950">Get Your QR Reward</h2>
            <p className="text-xs text-espresso-600 mt-0.5">No login needed · Takes 10 seconds</p>
          </div>
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-4 py-3.5 rounded-2xl bg-white border border-cream-300 text-sm font-medium focus:outline-none focus:border-caramel-500" />
          <div className="flex">
            <span className="inline-flex items-center px-3.5 rounded-l-2xl bg-cream-200/80 border border-r-0 border-cream-300 text-sm font-semibold text-espresso-800">+91</span>
            <input required maxLength={10} inputMode="numeric" placeholder="Mobile Number" value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="w-full px-4 py-3.5 rounded-r-2xl bg-white border border-cream-300 text-sm font-medium focus:outline-none focus:border-caramel-500" />
          </div>
          <input required type="date" aria-label="Date of Birth" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} className="w-full px-4 py-3.5 rounded-2xl bg-white border border-cream-300 text-sm font-medium focus:outline-none focus:border-caramel-500" />
          <label className="flex items-center justify-center gap-2 text-[11px] text-espresso-600 pt-1 cursor-pointer">
            <input type="checkbox" checked={form.whatsappConsent} onChange={(e) => setForm({ ...form, whatsappConsent: e.target.checked })} className="w-3.5 h-3.5 accent-espresso-900" />
            <span>Send my coupon on WhatsApp</span>
          </label>
          <button className="w-full py-4 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-caramel-400 text-espresso-950 font-bold text-sm shadow-gold hover:brightness-105 transition">
            Unlock My Coupon QR
          </button>
        </form>
      ) : !customer.hasSpun || isSpinning ? (
        <div className="flex flex-col items-center w-full max-w-md">
          <SpinWheel segments={segments} rotation={rotation} isSpinning={isSpinning} onSpinComplete={onStop} size={340} />
          <button
            disabled={isSpinning}
            onClick={handleSpin}
            className="mt-6 inline-flex items-center gap-2 px-9 py-4 rounded-full bg-gradient-to-r from-gold-500 to-caramel-400 text-espresso-950 font-bold uppercase tracking-wider shadow-gold"
          >
            <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
            {isSpinning ? 'Spinning...' : 'SPIN NOW'}
          </button>
        </div>
      ) : (
        <div className="w-full max-w-md bg-cream-50 text-espresso-900 rounded-3xl p-7 text-center shadow-luxe space-y-4">
          <p className="text-xs uppercase tracking-[0.22em] text-caramel-700 font-semibold">Your Reward</p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <div className="px-6 py-4 rounded-2xl bg-espresso-950 text-cream-50">
              <span className="font-serif text-5xl font-bold gold-shimmer-text">{customer.winningDiscount}%</span>
              <div className="text-[10px] uppercase tracking-widest mt-1">OFF</div>
            </div>
            <div className="p-2.5 bg-white rounded-2xl border border-cream-300">
              <QRCodeSVG value={customer.couponCode} size={96} fgColor="#1E130D" />
            </div>
          </div>
          <p className="font-mono text-2xl font-bold tracking-widest">{customer.couponCode}</p>
          <button onClick={() => navigator.clipboard.writeText(customer.couponCode).then(() => toast.success('Copied!'))} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">
            <Copy className="w-4 h-4 text-gold-300" /> Copy Coupon
          </button>
        </div>
      )}
    </div>
  );
}
