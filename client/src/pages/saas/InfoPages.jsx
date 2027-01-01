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
  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Thanks for reaching out! Our onboarding team will reply shortly.');
    setForm({ name: '', email: '', cafe: '', message: '' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <SaasHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="space-y-5">
          <p className="text-xs uppercase tracking-[0.28em] text-caramel-700 font-semibold">Contact & Sales</p>
          <h1 className="font-serif text-4xl font-semibold text-espresso-950">Launch Your Cafe on NEXORA</h1>
          <p className="text-sm text-espresso-700 leading-relaxed">
            Need a multi-branch custom plan, white-label setup, or help importing your cafe menu? Talk to our team directly.
          </p>
          <div className="space-y-3 text-sm text-espresso-800 pt-2">
            <p className="flex items-center gap-2.5"><Mail className="w-4 h-4 text-caramel-700" /> hello@nexora.com</p>
            <p className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-caramel-700" /> +91 98765 43210</p>
            <p className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-caramel-700" /> Mumbai & Bengaluru, India</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-cream-50 border border-cream-300 rounded-3xl p-7 shadow-soft space-y-4">
          <input required placeholder="Your Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <input required type="email" placeholder="Work Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <input placeholder="Cafe / Brand Name" value={form.cafe} onChange={(e) => setForm({ ...form, cafe: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <textarea required rows={4} placeholder="How can we help?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-white border border-cream-300 text-sm" />
          <button className="w-full py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold">Send Message</button>
        </form>
      </main>
      <Footer />
    </div>
  );
}
