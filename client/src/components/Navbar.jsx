import { Link, useLocation } from 'react-router-dom';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { NexoraLogo } from './NexoraLogo';
import { InstallAppButton } from './InstallAppButton';
import { useCustomer } from '../context/CustomerContext';

export function Navbar({ transparent = false }) {
  const location = useLocation();
  const { customer } = useCustomer();

  const isLightText = transparent;

  return (
    <header
      className={`w-full z-30 no-print transition-colors ${
        transparent
          ? 'absolute top-0 left-0 right-0 bg-gradient-to-b from-espresso-950/75 via-espresso-950/35 to-transparent'
          : 'sticky top-0 bg-cream-100/90 backdrop-blur-md border-b border-cream-300/80'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <NexoraLogo variant={isLightText ? 'light' : 'dark'} size="sm" showSubtitle />
        </Link>

        <nav className="flex items-center gap-2 sm:gap-2.5">
          <InstallAppButton
            variant={isLightText ? 'pill-light' : 'pill-dark'}
            label="App"
            className="sm:px-3.5"
          />
          {customer?.hasSpun && customer?.couponCode && location.pathname !== `/coupon/${customer.couponCode}` && (
            <Link
              to={`/coupon/${customer.couponCode}`}
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full transition ${
                isLightText
                  ? 'bg-gold-500/20 text-gold-200 border border-gold-300/40 hover:bg-gold-500/30'
                  : 'bg-espresso-900 text-cream-50 hover:bg-espresso-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">My Coupon</span>
              <span className="xs:hidden">Reward</span>
            </Link>
          )}
          <Link
            to="/admin"
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full border transition ${
              isLightText
                ? 'border-cream-100/30 text-cream-100 hover:bg-cream-50/10'
                : 'border-cream-300 text-espresso-700 hover:bg-cream-200/70'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Staff</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
