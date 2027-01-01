import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mail, Lock, User, Phone, Store, MapPin, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../../components/NexoraLogo';
import { useSaasAuth } from '../../context/SaasAuthContext';
import { saasApi } from '../../lib/saasApi';

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-espresso-950 px-4 py-12 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(201,162,39,0.14)_0%,transparent_55%)] pointer-events-none" />
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex justify-center">
            <NexoraLogo variant="light" size="md" showSubtitle />
          </Link>
        </div>
        <div className="bg-cream-50 border border-cream-300 rounded-[2rem] shadow-luxe p-7 sm:p-8">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso-900">{title}</h1>
          <p className="text-xs text-espresso-600 mt-1 mb-6">{subtitle}</p>
          {children}
        </div>
        <div className="text-center mt-5">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-cream-300/80 hover:text-gold-300">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to NEXORA Home
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SaasLoginPage() {
  const navigate = useNavigate();
  const { login } = useSaasAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await login(email, password);
      toast.success(`Welcome back, ${res.user.name}!`);
      if (res.user.role === 'super_admin') navigate('/super-admin', { replace: true });
      else if (res.user.role === 'staff') navigate('/verify', { replace: true });
      else navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign In to NEXORA" subtitle="Super Admin, Cafe Owners, Managers & Staff.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <Mail className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        </div>
        <div className="relative">
          <Lock className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        </div>
        <button disabled={busy} className="w-full py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-cream-50 text-sm font-semibold">
          {busy ? 'Signing in...' : 'Sign In'}
        </button>
        <div className="flex items-center justify-between text-xs pt-1">
          <Link to="/forgot-password" className="text-caramel-700 hover:underline">Forgot password?</Link>
          <Link to="/signup" className="text-espresso-800 font-semibold hover:underline">Create Cafe Account</Link>
        </div>
      </form>
    </AuthShell>
  );
}

export function SaasSignupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { setSession } = useSaasAuth();
  const [form, setForm] = useState({
    cafeName: '',
    ownerName: '',
    email: '',
    mobile: '',
    city: '',
    password: '',
    planSlug: params.get('plan') || 'professional',
  });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saasApi.registerCafe(form);
      setSession(res.token, res.user, res.tenant);
      toast.success(res.message);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Could not create cafe account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Launch Your Cafe" subtitle="14-day free trial • Starter 30-category menu auto-loaded.">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="relative">
          <Store className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input required placeholder="Cafe Name" value={form.cafeName} onChange={(e) => setForm({ ...form, cafeName: e.target.value })} className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        </div>
        <div className="relative">
          <User className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input required placeholder="Owner Full Name" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        </div>
        <div className="relative">
          <Mail className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input required type="email" placeholder="Owner Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="relative">
            <Phone className="w-4 h-4 text-caramel-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input required placeholder="Mobile" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="w-full pl-10 pr-3 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
          </div>
          <div className="relative">
            <MapPin className="w-4 h-4 text-caramel-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full pl-10 pr-3 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
          </div>
        </div>
        <select value={form.planSlug} onChange={(e) => setForm({ ...form, planSlug: e.target.value })} className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm">
          <option value="starter">Starter Plan (14-Day Trial)</option>
          <option value="professional">Professional Plan (14-Day Trial)</option>
          <option value="premium">Premium Plan (14-Day Trial)</option>
        </select>
        <div className="relative">
          <Lock className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
          <input required minLength={8} type="password" placeholder="Create Password (min 8 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        </div>
        <button disabled={busy} className="w-full py-3.5 rounded-full bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 text-cream-50 text-sm font-semibold">
          {busy ? 'Creating your cafe...' : 'Start Free Trial'}
        </button>
        <p className="text-center text-xs text-espresso-600">
          Already have an account? <Link to="/login" className="text-caramel-700 font-semibold hover:underline">Sign In</Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await saasApi.forgotPassword(email);
      setDone(true);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="We'll email you a secure single-use reset link.">
      {done ? (
        <div className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
          If an account exists for <b>{email}</b>, a password reset link has been sent.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input required type="email" placeholder="Registered Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
          <button className="w-full py-3.5 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">Send Reset Link</button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saasApi.resetPassword({ token: params.get('token') || '', password });
      toast.success(res.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Choose New Password" subtitle="Enter a strong password (minimum 8 characters).">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input required minLength={8} type="password" placeholder="New Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        <button disabled={busy} className="w-full py-3.5 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">
          {busy ? 'Updating...' : 'Save New Password'}
        </button>
      </form>
    </AuthShell>
  );
}

export function ActivateAccountPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setSession } = useSaasAuth();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saasApi.activateAccount({ token: params.get('token') || '', password });
      setSession(res.token, res.user, null);
      toast.success(res.message);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Activate Your Cafe Account" subtitle="Set your secure owner password to unlock your dashboard.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input required minLength={8} type="password" placeholder="Create Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 rounded-2xl bg-white border border-cream-300 text-sm" />
        <button disabled={busy} className="w-full py-3.5 rounded-full bg-espresso-900 text-cream-50 text-sm font-semibold">
          {busy ? 'Activating...' : 'Activate & Enter Dashboard'}
        </button>
      </form>
    </AuthShell>
  );
}
