import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { NexoraLogo } from '../NexoraLogo';
import { useSaasAuth } from '../../context/SaasAuthContext';

export function SaasHeader({ transparent = false }) {
  const [open, setOpen] = useState(false);
  const { user } = useSaasAuth();

  const dashPath = user?.role === 'super_admin' ? '/super-admin' : user ? '/dashboard' : '/login';
  const navLinks = [
    { to: '/features', label: 'Features' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/cafe/nexora-cafe/menu', label: 'Live Demo' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ];

  return (
    <header
      className={`w-full z-40 transition-colors ${
        transparent
          ? 'absolute top-0 left-0 right-0 bg-gradient-to-b from-espresso-950/90 via-espresso-950/50 to-transparent text-cream-50'
          : 'sticky top-0 bg-espresso-950/95 backdrop-blur-md border-b border-espresso-800 text-cream-50'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between">
        <Link to="/" className="focus:outline-none">
          <NexoraLogo variant="light" size="sm" showSubtitle />
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-cream-200/90">
          {navLinks.map((l) => (
            <Link key={l.to} to={l.to} className="hover:text-gold-300 transition">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          <Link
            to={dashPath}
            className="px-4 py-2 rounded-full border border-cream-100/25 text-xs font-semibold text-cream-100 hover:bg-cream-50/10 transition"
          >
            {user ? (user.role === 'super_admin' ? 'Super Admin' : 'Dashboard') : 'Sign In'}
          </Link>
          {!user && (
            <Link
              to="/signup"
              className="px-5 py-2 rounded-full bg-gradient-to-r from-gold-500 to-caramel-400 text-espresso-950 text-xs font-bold hover:brightness-105 transition shadow-gold"
            >
              Start Free Trial
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="md:hidden p-2 rounded-full text-cream-100 hover:bg-cream-50/10"
          aria-label="Toggle menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-espresso-950 border-t border-espresso-800 px-5 py-4 space-y-3">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block py-1.5 text-sm text-cream-100 hover:text-gold-300"
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <Link to={dashPath} onClick={() => setOpen(false)} className="text-center py-2.5 rounded-full border border-cream-100/25 text-sm font-semibold">
              {user ? 'Open Dashboard' : 'Sign In'}
            </Link>
            {!user && (
              <Link to="/signup" onClick={() => setOpen(false)} className="text-center py-2.5 rounded-full bg-gold-500 text-espresso-950 text-sm font-bold">
                Start Free Trial
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
