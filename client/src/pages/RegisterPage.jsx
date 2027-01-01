import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  User,
  Phone,
  Calendar,
  ArrowRight,
  MessageCircle,
  ShieldCheck,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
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

  // If already logged in as a registered customer, take them straight to their next step
  useEffect(() => {
    if (!loading && customer) {
      navigate(customer.hasSpun ? '/result' : '/spin', { replace: true });
    }
  }, [loading, customer, navigate]);

  if (loading) {
    return <LoadingSpinner fullScreen label="Preparing your NEXORA welcome..." />;
  }

  const maxDob = new Date();
  maxDob.setFullYear(maxDob.getFullYear() - 13);
  const maxDobStr = maxDob.toISOString().slice(0, 10);

  const validateClient = () => {
    const nextErrors = {};
    if (mode === 'register') {
      const name = form.fullName.trim();
      if (name.length < 2) nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
      else if (name.length > 80) nextErrors.fullName = 'Full name must be under 80 characters.';
    }

    if (!validateIndianMobileClient(form.mobileNumber)) {
      nextErrors.mobileNumber = 'Enter a valid 10-digit Indian mobile number (starting with 6–9).';
    }

    if (!form.dateOfBirth) {
      nextErrors.dateOfBirth = 'Please select your date of birth.';
    } else if (form.dateOfBirth > new Date().toISOString().slice(0, 10)) {
      nextErrors.dateOfBirth = 'Date of birth cannot be in the future.';
    } else if (mode === 'register' && form.dateOfBirth > maxDobStr) {
      nextErrors.dateOfBirth = 'You must be at least 13 years old to participate.';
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
        toast.success('Registration complete! Time to spin!');
        navigate('/spin', { replace: true });
      } else {
        const res = await api.recoverCustomer({
          mobileNumber: validateIndianMobileClient(form.mobileNumber),
          dateOfBirth: form.dateOfBirth,
        });
        setCustomerSession(res.token, res.customer);
        toast.success(`Welcome back, ${res.customer.fullName}!`);
        navigate(res.customer.hasSpun ? '/result' : '/spin', { replace: true });
      }
    } catch (err) {
      if (err.data?.errors) {
        setErrors(err.data.errors);
      }
      if (err.code === 'DUPLICATE_MOBILE') {
        setErrors({
          mobileNumber: err.message,
        });
        setMode('recover');
        toast('This number is already registered. Confirm your DOB to view your reward.', {
          icon: '☕',
        });
      } else {
        toast.error(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-100 bg-cafe-grain">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10 sm:py-14">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Desktop Editorial Visual */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="relative rounded-[2rem] overflow-hidden shadow-luxe border border-cream-300 aspect-[3/4]">
              <img
                src="/images/mobile-hero.jpg"
                alt="Iced caramel latte at NEXORA CAFE"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso-950/90 via-espresso-950/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-7 text-cream-50">
                <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-gold-300 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  NEXORA Loyalty Wheel
                </span>
                <h2 className="font-serif text-3xl font-semibold mt-2 leading-snug">
                  One quick step before your lucky spin.
                </h2>
                <p className="text-sm text-cream-300/90 mt-2">
                  Win between 2% and 10% OFF on your order with a unique instant coupon code.
                </p>
              </div>
            </div>
          </div>

          {/* Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 bg-cream-50 border border-cream-300/90 rounded-[2rem] shadow-luxe p-6 sm:p-9"
          >
            {/* Campaign Paused Banner */}
            {campaign && !campaign.enabled && (
              <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 text-sm">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>
                  Our Spin & Win campaign is temporarily paused right now. Please check back soon or ask our barista team!
                </p>
              </div>
            )}

            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 p-1 bg-cream-200/80 rounded-full mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrors({});
                }}
                className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-espresso-900 text-cream-50 shadow-sm'
                    : 'text-espresso-700 hover:text-espresso-950'
                }`}
              >
                New Guest
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('recover');
                  setErrors({});
                }}
                className={`py-2.5 px-3 rounded-full text-xs sm:text-sm font-semibold transition ${
                  mode === 'recover'
                    ? 'bg-espresso-900 text-cream-50 shadow-sm'
                    : 'text-espresso-700 hover:text-espresso-950'
                }`}
              >
                Already Registered?
              </button>
            </div>

            <div className="mb-6">
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso-900">
                {mode === 'register' ? 'Claim Your Spin Pass' : 'Retrieve Your Reward'}
              </h1>
              <p className="text-sm text-espresso-600 mt-1.5">
                {mode === 'register'
                  ? 'Enter your details below to unlock your exclusive one-time Spin & Win reward.'
                  : 'Enter your registered Indian mobile number and date of birth to reopen your coupon.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'register' && (
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Aarav Sharma"
                      value={form.fullName}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, fullName: e.target.value }));
                        setErrors((er) => ({ ...er, fullName: undefined }));
                      }}
                      className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border text-sm text-espresso-900 placeholder:text-espresso-400/70 focus:outline-none focus:ring-2 transition ${
                        errors.fullName
                          ? 'border-rose-400 focus:ring-rose-200'
                          : 'border-cream-300 focus:border-caramel-500 focus:ring-caramel-200/70'
                      }`}
                    />
                  </div>
                  {errors.fullName && (
                    <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.fullName}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="mobileNumber" className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                  Mobile Number (India) <span className="text-rose-600">*</span>
                </label>
                <div className="relative flex">
                  <span className="inline-flex items-center gap-1.5 px-3.5 rounded-l-2xl bg-cream-200/80 border border-r-0 border-cream-300 text-sm font-semibold text-espresso-800">
                    <Phone className="w-3.5 h-3.5 text-caramel-700" />
                    +91
                  </span>
                  <input
                    id="mobileNumber"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    autoComplete="tel-national"
                    placeholder="9876543210"
                    value={form.mobileNumber}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setForm((f) => ({ ...f, mobileNumber: digits }));
                      setErrors((er) => ({ ...er, mobileNumber: undefined }));
                    }}
                    className={`w-full px-4 py-3.5 rounded-r-2xl bg-white border text-sm text-espresso-900 tracking-wide placeholder:text-espresso-400/70 focus:outline-none focus:ring-2 transition ${
                      errors.mobileNumber
                        ? 'border-rose-400 focus:ring-rose-200'
                        : 'border-cream-300 focus:border-caramel-500 focus:ring-caramel-200/70'
                    }`}
                  />
                </div>
                {errors.mobileNumber && (
                  <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.mobileNumber}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="dateOfBirth" className="block text-xs font-semibold uppercase tracking-wider text-espresso-700 mb-1.5">
                  Date of Birth <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-caramel-600 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="dateOfBirth"
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.dateOfBirth}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, dateOfBirth: e.target.value }));
                      setErrors((er) => ({ ...er, dateOfBirth: undefined }));
                    }}
                    className={`w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white border text-sm text-espresso-900 focus:outline-none focus:ring-2 transition ${
                      errors.dateOfBirth
                        ? 'border-rose-400 focus:ring-rose-200'
                        : 'border-cream-300 focus:border-caramel-500 focus:ring-caramel-200/70'
                    }`}
                  />
                </div>
                {errors.dateOfBirth && (
                  <p className="mt-1.5 text-xs text-rose-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.dateOfBirth}
                  </p>
                )}
              </div>

              {mode === 'register' && (
                <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-cream-100 border border-cream-300/80 cursor-pointer hover:border-caramel-400 transition">
                  <input
                    type="checkbox"
                    checked={form.whatsappConsent}
                    onChange={(e) => setForm((f) => ({ ...f, whatsappConsent: e.target.checked }))}
                    className="mt-0.5 w-4 h-4 rounded border-caramel-400 text-espresso-900 focus:ring-caramel-400 accent-espresso-900"
                  />
                  <span className="text-xs text-espresso-700 leading-relaxed">
                    <span className="inline-flex items-center gap-1 font-semibold text-espresso-900">
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      WhatsApp Reward Consent
                    </span>
                    <br />
                    I agree to receive my winning coupon code and occasional promotional coffee offers from NEXORA CAFE on WhatsApp. You can opt out anytime.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting || (mode === 'register' && campaign && !campaign.enabled)}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full bg-espresso-900 hover:bg-espresso-800 disabled:opacity-60 disabled:cursor-not-allowed text-cream-50 font-semibold text-sm sm:text-base shadow-soft transition"
              >
                {submitting ? (
                  <span>{mode === 'register' ? 'Saving your pass...' : 'Checking your record...'}</span>
                ) : (
                  <>
                    <span>{mode === 'register' ? 'Continue to Spin & Win' : 'Find My Reward'}</span>
                    <ArrowRight className="w-4 h-4 text-gold-300" />
                  </>
                )}
              </button>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-espresso-600">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  One spin per mobile number • Encrypted & secure
                </span>
                <Link to="/privacy" className="underline underline-offset-2 text-caramel-700 hover:text-espresso-900 font-medium">
                  Privacy Policy
                </Link>
              </div>
            </form>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
