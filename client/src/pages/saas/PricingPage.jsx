import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Sparkles, ArrowRight } from 'lucide-react';
import { SaasHeader } from '../../components/saas/SaasHeader';
import { Footer } from '../../components/Footer';
import { saasApi } from '../../lib/saasApi';

const CYCLES = [
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
  { id: 'half_yearly', label: 'Half-Yearly' },
  { id: 'yearly', label: 'Yearly' },
];

export function PricingPage() {
  const [plans, setPlans] = useState([]);
  const [cycle, setCycle] = useState('monthly');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    saasApi
      .getPlans()
      .then((res) => setPlans(res.plans || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <SaasHeader />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs uppercase tracking-[0.28em] text-caramel-700 font-semibold">
            Transparent SaaS Pricing
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-espresso-950 mt-2">
            Plans That Grow With Your Cafe
          </h1>
          <p className="text-sm sm:text-base text-espresso-600 mt-3">
            Start with a 14-day free trial. Upgrade, pause, or switch billing cycles anytime. Prices exclude 18% GST.
          </p>

          <div className="mt-7 inline-flex flex-wrap justify-center p-1 rounded-full bg-cream-200 border border-cream-300">
            {CYCLES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCycle(c.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition ${
                  cycle === c.id ? 'bg-espresso-900 text-gold-200 shadow-sm' : 'text-espresso-700 hover:text-espresso-950'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 text-sm text-espresso-600">Loading plans...</div>
        ) : (
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {plans.map((p) => {
              const price = p.pricing?.[cycle] ?? p.pricing?.monthly ?? 0;
              return (
                <div
                  key={p.slug}
                  className={`rounded-[2rem] p-7 flex flex-col justify-between border shadow-soft transition ${
                    p.isPopular
                      ? 'bg-espresso-950 text-cream-50 border-gold-400/70 shadow-luxe md:-translate-y-2'
                      : 'bg-cream-50 text-espresso-900 border-cream-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-serif text-2xl font-semibold">{p.name}</h2>
                      {p.isPopular && (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gold-500/20 border border-gold-300/40 text-gold-200 text-[10px] font-bold uppercase tracking-wider">
                          <Sparkles className="w-3 h-3" /> Popular
                        </span>
                      )}
                    </div>
                    <p className={`text-xs ${p.isPopular ? 'text-cream-300' : 'text-espresso-600'}`}>
                      {p.tagline}
                    </p>

                    <div className="mt-6 flex items-baseline gap-1.5">
                      <span className={`font-serif text-5xl font-bold ${p.isPopular ? 'gold-shimmer-text' : 'text-espresso-950'}`}>
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      <span className={`text-xs ${p.isPopular ? 'text-cream-300' : 'text-espresso-600'}`}>
                        / {cycle.replace('_', '-')}
                      </span>
                    </div>

                    <ul className="mt-7 space-y-3 text-sm">
                      {(p.features || []).map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check className={`w-4 h-4 shrink-0 mt-0.5 ${p.isPopular ? 'text-gold-300' : 'text-emerald-700'}`} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={`/signup?plan=${p.slug}`}
                    className={`mt-8 w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full text-sm font-bold transition ${
                      p.isPopular
                        ? 'bg-gradient-to-r from-gold-500 to-caramel-400 text-espresso-950 hover:brightness-105'
                        : 'bg-espresso-900 text-cream-50 hover:bg-espresso-800'
                    }`}
                  >
                    Start {p.trialDays}-Day Free Trial
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
