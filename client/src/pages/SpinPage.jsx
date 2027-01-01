import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ShieldCheck, RotateCw, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { SpinWheel } from '../components/SpinWheel';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { fireCafeConfetti } from '../components/CelebrationOverlay';
import { useCustomer } from '../context/CustomerContext';
import { api } from '../lib/api';

const FALLBACK_SEGMENTS = [0, 2, 3, 5, 7, 10].map((d) => ({
  discount: d,
  label: `${d}% OFF`,
}));

export function SpinPage() {
  const navigate = useNavigate();
  const { customer, campaign, loading, setCustomer } = useCustomer();

  const [rotation, setRotation] = useState(0);
  const [isRequesting, setIsRequesting] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [pendingCustomer, setPendingCustomer] = useState(null);
  const completedRef = useRef(false);

  const segments = campaign?.segments?.length === 6 ? campaign.segments : FALLBACK_SEGMENTS;

  useEffect(() => {
    if (loading) return;
    if (!customer) {
      navigate('/register', { replace: true });
      return;
    }
    if (customer.hasSpun && !isSpinning && !pendingCustomer) {
      navigate('/result', { replace: true });
    }
  }, [loading, customer, isSpinning, pendingCustomer, navigate]);

  if (loading || !customer) {
    return <LoadingSpinner fullScreen label="Loading your lucky wheel..." />;
  }

  const handleSpinClick = async () => {
    if (isRequesting || isSpinning || customer.hasSpun) return;

    setIsRequesting(true);
    completedRef.current = false;

    try {
      // Backend securely computes the winning discount & locks the single spin BEFORE animation starts
      const res = await api.spinWheel();
      const winningDiscount = res.spinResult.discount;
      const segIdx = segments.findIndex((s) => s.discount === winningDiscount);
      const targetIndex = segIdx >= 0 ? segIdx : 0;

      const sliceAngle = 360 / segments.length;
      const sliceCenter = targetIndex * sliceAngle + sliceAngle / 2;
      // Land squarely inside the winning slice under the 12 o'clock pointer
      const jitter = (Math.random() - 0.5) * (sliceAngle * 0.42);
      const targetMod = ((360 - sliceCenter + jitter) % 360 + 360) % 360;
      const extraFullTurns = 6 * 360;

      setPendingCustomer(res.customer);
      setIsSpinning(true);
      setRotation((prev) => {
        const currentMod = ((prev % 360) + 360) % 360;
        const delta = ((targetMod - currentMod) + 360) % 360;
        return prev + extraFullTurns + delta;
      });
    } catch (err) {
      if (err.code === 'ALREADY_SPUN' && err.data?.customer) {
        setCustomer(err.data.customer);
        toast('You already used your spin! Showing your saved reward.', { icon: '☕' });
        navigate('/result', { replace: true });
      } else {
        toast.error(err.message || 'Could not complete your spin. Please try again.');
      }
    } finally {
      setIsRequesting(false);
    }
  };

  const handleWheelStop = () => {
    if (completedRef.current || !pendingCustomer) return;
    completedRef.current = true;

    const wonDiscount = pendingCustomer.winningDiscount ?? 0;
    if (wonDiscount > 0) {
      fireCafeConfetti();
    }

    setCustomer(pendingCustomer);
    setTimeout(() => {
      navigate('/result', { state: { freshSpin: true }, replace: true });
    }, 950);
  };

  const firstName = customer.fullName?.split(' ')[0] || 'Guest';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-espresso-950 via-espresso-900 to-espresso-950 text-cream-50">
      <Navbar transparent />

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-24 pb-14 relative overflow-hidden">
        {/* Ambient lighting orbs */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[520px] h-[520px] bg-gold-500/10 rounded-full blur-3xl pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-lg mx-auto relative z-10 mb-7"
        >
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gold-500/15 border border-gold-300/35 text-gold-200 text-[11px] font-semibold uppercase tracking-[0.2em]">
            <Sparkles className="w-3.5 h-3.5" />
            Welcome, {firstName}!
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-cream-50 mt-3 leading-tight">
            Spin & Win Your Reward
          </h1>
          <p className="text-sm text-cream-300/85 mt-2">
            Tap below for your exclusive one-time spin and unlock up to{' '}
            <span className="text-gold-300 font-semibold">10% OFF</span> your NEXORA coffee.
          </p>
        </motion.div>

        {campaign && !campaign.enabled ? (
          <div className="relative z-10 max-w-md w-full bg-espresso-800/80 border border-amber-400/40 rounded-3xl p-6 text-center">
            <AlertCircle className="w-10 h-10 text-amber-300 mx-auto mb-3" />
            <h2 className="font-serif text-xl text-cream-50">Campaign Temporarily Paused</h2>
            <p className="text-sm text-cream-300 mt-1.5">
              Please check with our cafe staff — your registration is saved safely!
            </p>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col items-center w-full max-w-md">
            <div className="w-full flex justify-center px-2 py-4">
              <SpinWheel
                segments={segments}
                rotation={rotation}
                isSpinning={isSpinning}
                onSpinComplete={handleWheelStop}
                size={360}
              />
            </div>

            <button
              type="button"
              onClick={handleSpinClick}
              disabled={isRequesting || isSpinning}
              className="mt-6 w-full max-w-xs inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-caramel-400 text-espresso-950 font-bold text-base tracking-wider uppercase shadow-gold hover:brightness-105 active:scale-[0.97] disabled:opacity-70 disabled:cursor-wait transition"
            >
              <RotateCw className={`w-5 h-5 ${isSpinning || isRequesting ? 'animate-spin' : ''}`} />
              <span>
                {isRequesting
                  ? 'Locking Reward...'
                  : isSpinning
                  ? 'Spinning...'
                  : 'SPIN NOW'}
              </span>
            </button>

            <div className="mt-5 flex items-center gap-1.5 text-xs text-cream-300/75 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-gold-300 shrink-0" />
              <span>Result generated securely on our server • One spin per guest</span>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
