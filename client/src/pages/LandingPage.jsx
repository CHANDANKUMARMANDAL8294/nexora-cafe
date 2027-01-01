import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Coffee, Gift, MessageCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { InstallAppButton } from '../components/InstallAppButton';
import { useCustomer } from '../context/CustomerContext';

const STEPS = [
  {
    icon: Coffee,
    title: 'Register in 20 Seconds',
    desc: 'Share your name, mobile number, and birthday so we can reserve your personal reward.',
  },
  {
    icon: Gift,
    title: 'Spin the Royal Wheel',
    desc: 'Take your exclusive one-time spin for a surprise discount of up to 10% OFF your visit.',
  },
  {
    icon: MessageCircle,
    title: 'Claim Your Coupon',
    desc: 'Receive your unique NEXORA code instantly on screen and via WhatsApp when opted in.',
  },
];

export function LandingPage() {
  const { customer, campaign } = useCustomer();

  const ctaTarget = !customer
    ? '/register'
    : customer.hasSpun
    ? `/result`
    : '/spin';

  const ctaLabel = !customer
    ? 'Unlock Your Surprise'
    : customer.hasSpun
    ? 'View My Reward'
    : 'Go to Spin Wheel';

  return (
    <div className="min-h-screen flex flex-col bg-cream-100">
      {/* Full-bleed Hero */}
      <section className="relative min-h-[92vh] sm:min-h-[88vh] flex flex-col justify-between overflow-hidden bg-espresso-950">
        <Navbar transparent />

        {/* Responsive editorial photography */}
        <picture className="absolute inset-0 w-full h-full">
          <source media="(min-width: 768px)" srcSet="/images/hero-cafe.jpg" />
          <img
            src="/images/mobile-hero.jpg"
            alt="NEXORA CAFE artisanal specialty coffee"
            className="w-full h-full object-cover object-center scale-[1.03]"
          />
        </picture>

        {/* Warm espresso editorial overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-espresso-950 via-espresso-950/60 to-espresso-950/45" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(201,162,39,0.12)_0%,transparent_65%)]" />

        {/* Spacer for header */}
        <div className="h-20" />

        {/* Center Hero Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 text-center py-12 sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/15 border border-gold-300/40 backdrop-blur-sm text-gold-200 text-xs font-semibold tracking-[0.18em] uppercase mb-6"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>QR Exclusive Loyalty Reward</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-serif text-4xl sm:text-6xl lg:text-7xl font-semibold text-cream-50 leading-[1.1] tracking-tight"
          >
            Welcome to{' '}
            <span className="gold-shimmer-text italic pr-1">NEXORA!</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="font-display text-xl sm:text-3xl text-cream-200/95 mt-4 tracking-wide"
          >
            Your Coffee, Your Luck, Your Reward!
          </motion.p>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="max-w-xl mx-auto text-sm sm:text-base text-cream-300/85 mt-4 leading-relaxed"
          >
            Thank you for visiting our cafe. Register once and spin the NEXORA reward wheel to unlock an instant discount coupon of up to 10% OFF on your crafted brew.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5"
          >
            <Link
              to={ctaTarget}
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-caramel-400 text-espresso-950 font-semibold text-base shadow-gold hover:brightness-105 active:scale-[0.98] transition"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>

            <InstallAppButton variant="hero-secondary" label="Download App" />

            {campaign && !campaign.enabled && (
              <span className="text-xs text-amber-200 bg-amber-950/60 border border-amber-400/40 px-4 py-2 rounded-full">
                Campaign is currently paused
              </span>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-cream-300/80"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
              Instant Coupon Code
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
              Up to 10% OFF
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
              Takes Under 30 Seconds
            </span>
          </motion.div>
        </div>

        {/* Bottom subtle wave divider */}
        <div className="relative z-10 h-10 flex items-end justify-center pb-3">
          <div className="w-16 h-1 rounded-full bg-gold-300/40" />
        </div>
      </section>

      {/* How It Works */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 bg-cream-100 bg-cafe-grain">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs uppercase tracking-[0.28em] text-caramel-700 font-semibold">
              Simple & Seamless
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso-900 mt-2">
              Three Steps to Your Reward
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="bg-cream-50 border border-cream-300/90 rounded-3xl p-7 shadow-soft hover:-translate-y-1 transition-transform"
                >
                  <div className="w-12 h-12 rounded-2xl bg-espresso-900 text-gold-300 flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-caramel-600">
                    Step 0{i + 1}
                  </span>
                  <h3 className="font-serif text-xl font-semibold text-espresso-900 mt-1">
                    {step.title}
                  </h3>
                  <p className="text-sm text-espresso-600 mt-2 leading-relaxed">{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cafe Experience Feature Banner */}
      <section className="py-12 sm:py-20 px-4 sm:px-6 bg-cream-200/50 border-t border-cream-300/70">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="rounded-3xl overflow-hidden shadow-luxe border border-cream-300 aspect-[4/3]">
            <img
              src="/images/cafe-experience.jpg"
              alt="NEXORA handcrafted cappuccino and pastry"
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.26em] text-caramel-700 font-semibold">
              Crafted with Passion
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso-900 leading-tight">
              Every Cup Deserves a Little Surprise.
            </h2>
            <p className="text-sm sm:text-base text-espresso-700 leading-relaxed">
              From single-origin espresso pours to slow-whisked caramel lattes and flaky butter croissants — NEXORA CAFE celebrates every visit with a moment of delight.
            </p>
            <div className="pt-2">
              <Link
                to={ctaTarget}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold hover:bg-espresso-800 transition shadow-soft"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4 text-gold-300" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
