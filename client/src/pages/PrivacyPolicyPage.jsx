import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

const SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'When you participate in the NEXORA CAFE QR-based Spin & Win loyalty program, we collect your Full Name, 10-digit Indian Mobile Number, Date of Birth, and your WhatsApp promotional messaging consent preference. We also record your spin reward, unique coupon code, redemption status, and minimal technical metadata (hashed IP address and browser agent) solely for fraud prevention.',
  },
  {
    title: '2. How We Use Your Information',
    body: 'Your information is used strictly to: (a) administer the Spin & Win campaign and enforce one spin per registered customer, (b) generate and verify your unique discount coupon at NEXORA CAFE, (c) celebrate special occasions such as birthday rewards, (d) maintain internal loyalty records in our secured database and connected Google Sheets ledger, and (e) send your coupon code and café promotions via the official WhatsApp Business Cloud API only if you explicitly opted in.',
  },
  {
    title: '3. WhatsApp Consent & Opt-Out',
    body: 'Providing promotional WhatsApp consent is completely optional for receiving your reward on screen. If you opt in, NEXORA CAFE may send approved template messages through the official WhatsApp Cloud API containing your reward coupon and seasonal offers. You may withdraw consent at any time by replying "STOP" on WhatsApp or requesting removal at the cafe counter.',
  },
  {
    title: '4. Data Security & Storage',
    body: 'All registrations and rewards are stored securely in MongoDB with server-side validation, rate limiting, and access-controlled admin authentication. Third-party API credentials (Google Sheets API and WhatsApp Cloud API) remain strictly server-side and are never exposed in customer browsers. We never sell, rent, or trade your personal data to external marketers.',
  },
  {
    title: '5. Cookies & Local Session',
    body: 'We use essential session cookies/tokens exclusively to keep you connected to your Spin & Win pass and coupon code after registering. We do not deploy invasive third-party advertising trackers.',
  },
  {
    title: '6. Fair Play & Campaign Terms',
    body: 'Every Spin & Win result is generated and locked server-side using cryptographically secure randomness. Maximum discounts are strictly capped at 10% OFF. Each registered mobile number may spin only once, and each generated coupon may be redeemed only once prior to its expiry date.',
  },
  {
    title: '7. Your Rights & Contact',
    body: 'You may request access to, correction of, or deletion of your registered customer data at any time by speaking with our cafe manager or contacting us at privacy@nexoracafe.com.',
  },
];

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <Link
          to="/register"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-caramel-700 hover:text-espresso-900 mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Registration
        </Link>

        <article className="bg-cream-50 border border-cream-300 rounded-[2rem] shadow-soft p-6 sm:p-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl bg-espresso-900 text-gold-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-caramel-700 font-semibold">
                Legal & Trust
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso-900">
                Privacy Policy
              </h1>
            </div>
          </div>

          <p className="text-xs text-espresso-500 mb-7">
            Last updated: December 2026 • NEXORA CAFE Loyalty Program
          </p>

          <div className="space-y-6">
            {SECTIONS.map((s) => (
              <section key={s.title}>
                <h2 className="font-serif text-lg font-semibold text-espresso-900 mb-1.5">
                  {s.title}
                </h2>
                <p className="text-sm text-espresso-700 leading-relaxed">{s.body}</p>
              </section>
            ))}
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
