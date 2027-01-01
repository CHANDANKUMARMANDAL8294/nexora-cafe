import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, Phone, MapPin, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { SaasHeader } from '../../components/saas/SaasHeader';
import { Footer } from '../../components/Footer';

export function FeaturesPage() {
  const modules = [
    { title: 'Multi-Tenant SaaS Architecture', desc: 'Independent cafe databases, logins, branding, menus, customers, QR codes, analytics, and integrations on a single scalable cloud.' },
    { title: '30+ Category Digital Menu', desc: 'Pre-loaded starter catalog with Coffee, Tea, Pizza, Burgers, Pasta, Shakes, Desserts & more. Custom variants, add-ons, CSV import & bulk pricing.' },
    { title: 'Spin & Win QR Loyalty', desc: 'Cryptographically random server-side prize wheel with configurable odds, max discount lock, unique coupons & camera QR redemption.' },
    { title: 'Google Sheets & WhatsApp', desc: 'Each cafe connects its own Google Sheet and official WhatsApp Business API (Meta Cloud, Twilio, AiSensy, Interakt) with encrypted token storage.' },
    { title: 'Razorpay Subscription Billing', desc: 'Monthly, quarterly, half-yearly & yearly plans with HMAC-verified payments, webhook reliability, GST invoices & grace periods.' },
    { title: 'Super Admin Command Center', desc: 'Track MRR, ARR, active/trial/expired cafes, manually onboard owners via single-use email invites, and configure plan pricing live.' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <SaasHeader />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs uppercase tracking-[0.26em] text-caramel-700 font-semibold">Platform Capabilities</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-espresso-950 mt-2">
            Engineered for Hospitality Growth
          </h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((m) => (
            <div key={m.title} className="bg-cream-50 border border-cream-300 rounded-3xl p-7 shadow-soft">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 mb-3" />
              <h2 className="font-serif text-xl font-semibold text-espresso-900">{m.title}</h2>
              <p className="text-sm text-espresso-600 mt-2 leading-relaxed">{m.desc}</p>
            </div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to="/pricing" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-espresso-900 text-cream-50 font-semibold text-sm hover:bg-espresso-800">
            Compare Plans <ArrowRight className="w-4 h-4 text-gold-300" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <SaasHeader />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-16">
        <div className="bg-cream-50 border border-cream-300 rounded-[2rem] p-8 sm:p-12 shadow-soft space-y-5">
          <p className="text-xs uppercase tracking-[0.28em] text-caramel-700 font-semibold">About NEXORA</p>
          <h1 className="font-serif text-4xl font-semibold text-espresso-950">
            Transforming Cafe Hospitality Across India
          </h1>
          <p className="text-sm sm:text-base text-espresso-700 leading-relaxed">
            NEXORA was born inside a specialty coffee shop that wanted more than a static paper menu. We combined luxury hospitality design, interactive QR loyalty, live analytics, and official messaging integrations into a single commercial SaaS platform built for hundreds of independent cafes and growing chains.
          </p>
          <p className="text-sm sm:text-base text-espresso-700 leading-relaxed">
            Every tenant enjoys complete data isolation, encrypted API credentials, customizable branding, and effortless table-side customer experiences — all powered from one reliable cloud infrastructure.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', cafe: '', message: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
      const res = await fetch(`${apiBase}/api/public/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Could not send message.');
      toast.success(data.message || 'Message received!');
      setForm({ name: '', email: '', cafe: '', message: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <SaasHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="space-y-5">
          <p className="text-xs uppercase tracking-[0.28em] text-caramel-700 font-semibold">Contact & Sales</p>
          <h1 className="font-serif text-4xl font-semibold text-espresso-950">Launch Your Cafe on NEXORA</h1>
          <p className="text-sm text-espresso-700 leading-relaxed">
            Need a cafe account, multi-branch custom plan, or help importing your cafe menu? Reach out to our team directly.
          </p>
          <div className="space-y-3 text-sm text-espresso-800 pt-2">
            <a href="mailto:thechandankumarofficial@gmail.com" className="flex items-center gap-2.5 hover:text-caramel-700 transition">
              <Mail className="w-4 h-4 text-caramel-700 shrink-0" />
              thechandankumarofficial@gmail.com
            </a>
            <a href="tel:+918294351636" className="flex items-center gap-2.5 hover:text-caramel-700 transition">
              <Phone className="w-4 h-4 text-caramel-700 shrink-0" />
              +91 8294351636
            </a>
            <p className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-caramel-700 shrink-0" />
              Jagatpura, Jaipur
            </p>
          </div>
          <a
            href="https://wa.me/918294351636?text=Hi%20NEXORA!%20I%20want%20to%20onboard%20my%20cafe."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition"
          >
            Message on WhatsApp (+91 8294351636)
          </a>
        </div>

        <form onSubmit={handleSubmit} className="bg-cream-50 border border-cream-300 rounded-3xl p-7 shadow-soft space-y-4">
          <input required placeholder="Your Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <input required type="email" placeholder="Work Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <input placeholder="Cafe / Brand Name" value={form.cafe} onChange={(e) => setForm({ ...form, cafe: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <textarea required rows={4} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <button disabled={busy} className="w-full py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-cream-50 text-sm font-semibold">
            {busy ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </main>
      <Footer />
    </div>
  );
}
