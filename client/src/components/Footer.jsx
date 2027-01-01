import { Link } from 'react-router-dom';
import { NexoraLogo } from './NexoraLogo';
import { InstallAppButton } from './InstallAppButton';

export function Footer() {
  return (
    <footer className="bg-espresso-950 text-cream-300 border-t border-espresso-800/80 no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col items-center sm:items-start gap-2">
            <NexoraLogo variant="light" size="sm" showSubtitle />
            <p className="text-xs text-cream-400/80">
              Artisanal roasts, crafted moments & exclusive rewards.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm text-cream-300/90">
            <Link to="/" className="hover:text-gold-300 transition">Home</Link>
            <Link to="/register" className="hover:text-gold-300 transition">Spin & Win</Link>
            <Link to="/privacy" className="hover:text-gold-300 transition">Privacy Policy</Link>
            <Link to="/verify" className="hover:text-gold-300 transition">Staff Redemption</Link>
            <Link to="/admin" className="hover:text-gold-300 transition">Admin</Link>
            <InstallAppButton variant="footer-link" label="Download App" />
          </div>
        </div>
        <div className="mt-8 pt-5 border-t border-espresso-800/80 text-center sm:text-left flex flex-col sm:flex-row justify-between gap-2 text-xs text-cream-400/70">
          <p>© {new Date().getFullYear()} NEXORA CAFE. All rights reserved.</p>
          <p>Max reward capped at 10% OFF • One spin per registered guest.</p>
        </div>
      </div>
    </footer>
  );
}
