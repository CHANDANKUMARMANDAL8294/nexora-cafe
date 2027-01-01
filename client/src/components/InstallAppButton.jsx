import { Download } from 'lucide-react';
import { useInstall } from '../context/InstallContext';

/**
 * Reusable Install / Download App button powered by PWA beforeinstallprompt + iOS/browser guide fallback.
 * Automatically hides itself once the app is already installed in standalone mode.
 */
export function InstallAppButton({
  variant = 'pill-light',
  label = 'Download App',
  className = '',
}) {
  const { isInstalled, triggerInstall } = useInstall();

  if (isInstalled) return null;

  const variants = {
    'pill-light':
      'inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full border border-gold-300/40 bg-gold-500/15 text-gold-200 hover:bg-gold-500/25 transition whitespace-nowrap',
    'pill-dark':
      'inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-full border border-caramel-400/60 bg-cream-200/80 text-espresso-900 hover:bg-cream-300/80 transition whitespace-nowrap',
    'hero-secondary':
      'w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full border border-cream-100/35 bg-espresso-950/45 backdrop-blur-sm text-cream-50 font-semibold text-sm sm:text-base hover:bg-cream-50/15 active:scale-[0.98] transition',
    'footer-link':
      'inline-flex items-center gap-1.5 text-xs sm:text-sm text-gold-300 hover:text-gold-200 font-medium transition',
  };

  return (
    <button
      type="button"
      onClick={triggerInstall}
      className={`${variants[variant] || variants['pill-dark']} ${className}`}
    >
      <Download className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
