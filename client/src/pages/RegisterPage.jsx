import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Phone, Calendar, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { NexoraLogo } from '../components/NexoraLogo';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useCustomer } from '../context/CustomerContext';
import { api } from '../lib/api';
import { validateIndianMobileClient } from '../lib/utils';

export function RegisterPage() {
  const navigate = useNavigate();
  const { customer, campaign, loading, setCustomerSession } = useCustomer();

  const [mode, setMode] = useState('register'); // 'register' | 'recover'
  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    dateOfBirth: '',
    whatsappConsent: true,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && customer) {
      navigate(customer.hasSpun ? '/result' : '/spin', { replace: true });
    }
  }, [loading, customer, navigate]);

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading NEXORA..." />;
  }

  const maxDob = new Date();
  maxDob.setFullYear(maxDob.getFullYear() - 13);
  const maxDobStr = maxDob.toISOString().slice(0, 10);

  const validateClient = () => {
    const nextErrors = {};
    if (mode === 'register' && form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name.';
    }
    if (!validateIndianMobileClient(form.mobileNumber)) {
      nextErrors.mobileNumber = 'Enter a valid 10-digit mobile number.';
    }
    if (!form.dateOfBirth) {
      nextErrors.dateOfBirth = 'Select your date of birth.';
    } else if (form.dateOfBirth > new Date().toISOString().slice(0, 10)) {
      nextErrors.dateOfBirth = 'Invalid date of birth.';
    } else if (mode === 'register' && form.dateOfBirth > maxDobStr) {
      nextErrors.dateOfBirth = 'Minimum age is 13 years.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateClient()) return;

    setSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await api.registerCustomer({
          fullName: form.fullName.trim(),
          mobileNumber: validateIndianMobileClient(form.mobileNumber),
          dateOfBirth: form.dateOfBirth,
          whatsappConsent: form.whatsappConsent,
        });
        setCustomerSession(res.token, res.customer);
        toast.success('Welcome to NEXORA!');
        navigate('/spin', { replace: true });
      } else {
        const res = await api.recoverCustomer({
          mobileNumber: validateIndianMobileClient(form.mobileNumber),
          dateOfBirth: form.dateOfBirth,
        });
        setCustomerSession(res.token, res.customer);
        navigate(res.customer.hasSpun ? '/result' : '/spin', { replace: true });
      }
    } catch (err) {
      if (err.data?.errors) setErrors(err.data.errors);
      if (err.code === 'DUPLICATE_MOBILE') {
        setMode('recover');
        toast('Already registered — confirm DOB for your QR.', { icon: '☕' });
      } else {
        toast.error(err.message || 'Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-espresso-950 px-4 py-8">
      {/* Subtle luxury cafe photo backdrop */}
      <picture className="absolute inset-0 w-full h-full">
        <source media="(min-width: 768px)" srcSet="/images/hero-cafe.jpg" />
        <img
          src="/images/mobile-hero.jpg"
          alt="NEXORA CAFE"
          className="w-full h-full object-cover object-center scale-105 opacity-45"
        />
      </picture>
      <div className="absolute inset-0 bg-gradient-to-b from-espresso-950/75 via-espresso-950/65 to-espresso-950/90" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 w-full max-w-[400px]"
      >
        {/* Minimal Brand Header */}
        <div className="flex justify-center mb-6">
          <NexoraLogo variant="light" size="md" showSubtitle />
        </div>

        {/* Ultra-Clean 3-Field Glass-Cream Card */}
        <div className="bg-cream-50/95 backdrop-blur-xl border border-gold-300/35 rounded-[2rem] shadow-luxe p-6 sm:p-8">
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-espresso-900 text-gold-300 text-[10px] font-bold uppercase tracking-[0.2em]">
              <Sparkles className="w-3 h-3" />
              Up to 10% OFF
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso-950 mt-3">
              {mode === 'register' ? 'Get Your QR Reward' : 'View Your QR'}
            </h1>
            <p className="text-xs text-espresso-600 mt-1">
              {mode === 'register' ? 'No login needed · Takes 10 seconds' : 'Enter mobile & birthday'}
            </p>
          </div>

          {campaign && !campaign.enabled && (
            <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs text-center">
              Campaign temporarily paused.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <div>
                <div className="relative">
                  <User className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="Full Name"
                    value={form.fullName}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, fullName: e.target.value }));
                      setErrors((er) => ({ ...er, fullName: undefined }));
                    }}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border text-sm font-medium text-espresso-950 placeholder:text-espresso-400 focus:outline-none focus:ring-2 transition ${
                      errors.fullName
                        ? 'border-rose-400 focus:ring-rose-200'
                        : 'border-cream-300 focus:border-caramel-500 focus:ring-caramel-200/70'
                    }`}
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1 pl-2">
                    <AlertCircle className="w-3 h-3" /> {errors.fullName}
                  </p>
                )}
              </div>
            )}

            <div>
              <div className="relative flex">
                <span className="inline-flex items-center gap-1 px-3.5 rounded-l-2xl bg-cream-200/80 border border-r-0 border-cream-300 text-sm font-semibold text-espresso-800">
                  <Phone className="w-3.5 h-3.5 text-caramel-700" />
                  +91
                </span>
                <input
                  id="mobileNumber"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel-national"
                  placeholder="Mobile Number"
                  value={form.mobileNumber}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setForm((f) => ({ ...f, mobileNumber: digits }));
                    setErrors((er) => ({ ...er, mobileNumber: undefined }));
                  }}
                  className={`w-full px-4 py-3.5 rounded-r-2xl bg-white border text-sm font-medium text-espresso-950 tracking-wide placeholder:text-espresso-400 focus:outline-none focus:ring-2 transition ${
                    errors.mobileNumber
                      ? 'border-rose-400 focus:ring-rose-200'
                      : 'border-cream-300 focus:border-caramel-500 focus:ring-caramel-200/70'
                  }`}
                />
              </div>
              {errors.mobileNumber && (
                <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1 pl-2">
                  <AlertCircle className="w-3 h-3" /> {errors.mobileNumber}
                </p>
              )}
            </div>

            <div>
              <div className="relative">
                <Calendar className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="dateOfBirth"
                  type="date"
                  max={new Date().toISOString().slice(0, 10)}
                  aria-label="Date of Birth"
                  value={form.dateOfBirth}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, dateOfBirth: e.target.value }));
                    setErrors((er) => ({ ...er, dateOfBirth: undefined }));
                  }}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border text-sm font-medium text-espresso-950 focus:outline-none focus:ring-2 transition ${
                    errors.dateOfBirth
                      ? 'border-rose-400 focus:ring-rose-200'
                      : 'border-cream-300 focus:border-caramel-500 focus:ring-caramel-200/70'
                  }`}
                />
              </div>
              {errors.dateOfBirth && (
                <p className="mt-1 text-[11px] text-rose-600 flex items-center gap-1 pl-2">
                  <AlertCircle className="w-3 h-3" /> {errors.dateOfBirth}
                </p>
              )}
            </div>

            {mode === 'register' && (
              <label className="flex items-center justify-center gap-2 pt-1 cursor-pointer text-[11px] text-espresso-600">
                <input
                  type="checkbox"
                  checked={form.whatsappConsent}
                  onChange={(e) => setForm((f) => ({ ...f, whatsappConsent: e.target.checked }))}
                  className="w-3.5 h-3.5 rounded accent-espresso-900"
                />
                <span>Send my coupon on WhatsApp</span>
                <span className="text-espresso-400">·</span>
                <Link to="/privacy" className="underline text-caramel-700 hover:text-espresso-900">
                  Privacy
                </Link>
              </label>
            )}

            <button
              type="submit"
              disabled={submitting || (mode === 'register' && campaign && !campaign.enabled)}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full bg-gradient-to-r from-gold-500 via-gold-400 to-caramel-400 hover:brightness-105 active:scale-[0.98] disabled:opacity-60 text-espresso-950 font-bold text-sm sm:text-base shadow-gold transition"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'register'
                  ? 'Unlock My Coupon QR'
                  : 'Show My QR'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === 'register' ? 'recover' : 'register'));
                setErrors({});
              }}
              className="text-xs font-medium text-caramel-700 hover:text-espresso-950 transition"
            >
              {mode === 'register' ? 'Already registered? View QR' : 'New guest? Register here'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
