import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ArrowLeft, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../components/NexoraLogo';
import { useAdmin } from '../context/AdminContext';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, login } = useAdmin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      const from = location.state?.from;
      const target = from || (user.role === 'admin' ? '/admin' : '/verify');
      navigate(target, { replace: true });
    }
  }, [user, navigate, location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      toast.success(`Signed in as ${loggedIn.name}`);
      const target = loggedIn.role === 'admin' ? '/admin' : '/verify';
      navigate(target, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-espresso-950 px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(201,162,39,0.12)_0%,transparent_55%)] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-7">
          <Link to="/" className="inline-flex justify-center">
            <NexoraLogo variant="light" size="md" showSubtitle />
          </Link>
        </div>

        <div className="bg-cream-50 border border-cream-300 rounded-[2rem] shadow-luxe p-7 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-9 h-9 rounded-xl bg-espresso-900 text-gold-300 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-espresso-900">Staff & Admin Sign In</h1>
            </div>
          </div>
          <p className="text-xs text-espresso-600 mb-6">
            Authorized NEXORA CAFE personnel only. Access campaign analytics or redeem customer coupons.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="admin@nexoracafe.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm text-espresso-900 focus:outline-none focus:border-caramel-500 focus:ring-2 focus:ring-caramel-200"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-11 py-3 rounded-2xl bg-white border border-cream-300 text-sm text-espresso-900 focus:outline-none focus:border-caramel-500 focus:ring-2 focus:ring-caramel-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-espresso-500 hover:text-espresso-800"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-cream-50 font-semibold text-sm transition shadow-soft"
            >
              {submitting ? 'Signing in...' : 'Sign In Securely'}
            </button>
          </form>
        </div>

        <div className="text-center mt-5">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-cream-300/80 hover:text-gold-300 transition">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Customer Landing Page
          </Link>
        </div>
      </div>
    </div>
  );
}
