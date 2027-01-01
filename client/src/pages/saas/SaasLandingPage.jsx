import { lazy, Suspense, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  QrCode,
  UtensilsCrossed,
  Gift,
  MessageCircle,
  FileSpreadsheet,
  ShieldCheck,
  BarChart3,
  Globe,
  Sparkles,
  Check,
} from 'lucide-react';
import { SaasHeader } from '../../components/saas/SaasHeader';
import { Footer } from '../../components/Footer';

const NexoraHero3D = lazy(() =>
  import('../../components/three/NexoraHero3D').then((m) => ({ default: m.NexoraHero3D }))
);

const FEATURES = [
  { icon: UtensilsCrossed, title: 'Dynamic Digital Menu', desc: '30+ starter categories, unlimited custom items, variants, add-ons, veg/vegan tags, CSV bulk import & instant price updates.' },
  { icon: Gift, title: 'Spin & Win QR Loyalty', desc: 'Tamper-proof server-side wheel with configurable odds, strict max-discount caps, unique coupons & one-tap staff redemption.' },
  { icon: QrCode, title: 'Multi-QR Table System', desc: 'Tenant-isolated PNG/SVG QR codes for tables, counters, and campaigns — regenerate anytime with zero cross-cafe leakage.' },
  { icon: FileSpreadsheet, title: 'Per-Cafe Google Sheets', desc: 'Every cafe links its own Google Sheet with live 12-column sync, retry queue & zero duplicate rows.' },
  { icon: MessageCircle, title: 'WhatsApp Business API', desc: 'Official Meta Cloud, Twilio, AiSensy & Interakt support with encrypted credentials and honest delivery tracking.' },
  { icon: Globe, title: 'Subdomains & White-Label', desc: 'Launch at cafe.nexora.com or attach your own custom domain with custom colors, logo, cover & themes.' },
  { icon: BarChart3, title: 'Owner & Super Admin Analytics', desc: 'Real-time customer retention, MRR/ARR, churn, redemption stats, birthday lists & CSV exports.' },
  { icon: ShieldCheck, title: 'Bank-Grade Tenant Isolation', desc: 'JWT RBAC (Super Admin, Owner, Manager, Staff), encrypted API keys, audit logs, rate limits & Razorpay HMAC verification.' },
];

export function SaasLandingPage() {
  const heroTextRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }, heroTextRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-espresso-950 text-cream-50">
      {/* Cinematic 3D Hero */}
      <section className="relative min-h-[94vh] flex flex-col justify-between overflow-hidden">
        <SaasHeader transparent />

        {/* Lazy-loaded WebGL 3D Scene with static fallback */}
        <div className="absolute inset-0 z-0">
          <Suspense
            fallback={
              <img src="/images/hero-cafe.jpg" alt="NEXORA" className="w-full h-full object-cover opacity-80" />
            }
          >
            <NexoraHero3D />
          </Suspense>
          <div className="absolute inset-0 bg-gradient-to-r from-espresso-950/90 via-espresso-950/55 to-espresso-950/25 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso-950 via-transparent to-espresso-950/45 pointer-events-none" />
        </div>

        <div className="h-20" />

        <div ref={heroTextRef} className="relative z-10 max-w-7xl w-full mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <div className="max-w-2xl">
            <div className="hero-reveal inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/15 border border-gold-300/40 backdrop-blur-md text-gold-200 text-[11px] font-semibold uppercase tracking-[0.24em] mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Multi-Tenant Cafe SaaS Platform
            </div>

            <h1 className="hero-reveal font-serif text-4xl sm:text-6xl lg:text-7xl font-semibold leading-[1.06] tracking-tight text-cream-50">
              Run Every Cafe on{' '}
              <span className="gold-shimmer-text italic pr-1">NEXORA.</span>
            </h1>

            <p className="hero-reveal text-base sm:text-lg text-cream-200/90 mt-5 leading-relaxed max-w-xl">
              One commercial hospitality platform powering custom cafe websites, dynamic 30+ category QR digital menus, Spin & Win loyalty rewards, WhatsApp automation, Google Sheets sync, and Razorpay subscriptions.
            </p>

            <div className="hero-reveal mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-caramel-400 text-espresso-950 font-bold text-sm sm:text-base shadow-gold hover:brightness-105 transition"
              >
                Request Cafe Onboarding
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/cafe/nexora-cafe"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full border border-cream-100/30 bg-espresso-950/50 backdrop-blur-sm text-cream-50 font-semibold text-sm hover:bg-cream-50/10 transition"
              >
                Explore Live Cafe Demo
              </Link>
            </div>

            <div className="hero-reveal mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-cream-300/85">
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-gold-300" /> Strict Tenant Isolation</span>
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-gold-300" /> Unlimited Menu Items</span>
              <span className="inline-flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-gold-300" /> Launch in 5 Minutes</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 h-10" />
      </section>

      {/* Platform Features Grid */}
      <section className="bg-cream-100 text-espresso-900 py-20 px-4 sm:px-6 bg-cafe-grain">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs uppercase tracking-[0.28em] text-caramel-700 font-semibold">
              Built for Modern Cafe Chains & Independents
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold mt-2 text-espresso-950">
              Everything Your Cafes Need in One Cloud
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-cream-50 border border-cream-300 rounded-3xl p-6 shadow-soft hover:-translate-y-1 transition-transform"
                >
                  <div className="w-11 h-11 rounded-2xl bg-espresso-900 text-gold-300 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-espresso-900">{f.title}</h3>
                  <p className="text-xs sm:text-sm text-espresso-600 mt-2 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Flagship Demo Callout */}
      <section className="bg-espresso-900 py-16 px-4 sm:px-6 border-t border-espresso-800">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.26em] text-gold-300 font-semibold">
              Already Visiting NEXORA CAFE?
            </p>
            <h2 className="font-serif text-3xl font-semibold text-cream-50 mt-1">
              Scan, Spin & Win up to 10% OFF Today
            </h2>
            <p className="text-sm text-cream-300/85 mt-1.5">
              Access our flagship digital menu or try the live QR Spin & Win loyalty wheel.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/cafe/nexora-cafe/menu" className="px-6 py-3 rounded-full border border-gold-300/40 text-gold-200 text-sm font-semibold hover:bg-gold-500/15 transition">
              View Digital Menu
            </Link>
            <Link to="/register" className="px-6 py-3 rounded-full bg-gold-500 text-espresso-950 text-sm font-bold hover:brightness-105 transition">
              Spin & Win
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
