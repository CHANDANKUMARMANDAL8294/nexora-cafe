import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { X, Share, PlusSquare, MoreVertical, Download, Smartphone, CheckCircle2 } from 'lucide-react';
import { NexoraLogo } from '../components/NexoraLogo';

const InstallContext = createContext(null);

function detectIsIos() {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua) && !window.MSStream;
}

function detectIsStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export function InstallProvider({ children }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(() => detectIsStandalone());
  const [showGuide, setShowGuide] = useState(false);
  const isIos = detectIsIos();

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
      toast.success('NEXORA CAFE app installed on your device!');
    };

    const media = window.matchMedia?.('(display-mode: standalone)');
    const onMediaChange = (e) => {
      if (e.matches) setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    media?.addEventListener?.('change', onMediaChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      media?.removeEventListener?.('change', onMediaChange);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (isInstalled) {
      toast('NEXORA CAFE is already installed!', { icon: '☕' });
      return;
    }

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setDeferredPrompt(null);
          return;
        }
      } catch {
        // Fall through to manual guide modal
      }
    }

    setShowGuide(true);
  }, [deferredPrompt, isInstalled]);

  return (
    <InstallContext.Provider
      value={{
        canNativePrompt: Boolean(deferredPrompt),
        isInstalled,
        isIos,
        triggerInstall,
      }}
    >
      {children}

      {/* Sleek Install Guide Modal (for iOS Safari or when browser native prompt isn't active) */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/75 backdrop-blur-sm p-4">
          <div className="bg-cream-50 border border-cream-300 rounded-3xl max-w-sm w-full overflow-hidden shadow-luxe relative">
            <div className="bg-espresso-950 text-cream-50 px-6 pt-6 pb-5 text-center relative">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="absolute top-3.5 right-3.5 p-2 rounded-full text-cream-200 hover:bg-cream-50/10 transition"
                aria-label="Close install instructions"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex justify-center mb-3">
                <NexoraLogo variant="light" size="sm" showSubtitle />
              </div>
              <h3 className="font-serif text-xl font-semibold">Install NEXORA CAFE App</h3>
              <p className="text-xs text-cream-300/85 mt-1">
                Fast access from your home screen — just like a native app!
              </p>
            </div>

            <div className="p-6 space-y-4">
              {isIos ? (
                <ol className="space-y-3.5 text-sm text-espresso-800">
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-espresso-900 text-gold-300 text-xs font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="pt-0.5 leading-snug">
                      Tap the <b>Share</b> button{' '}
                      <Share className="inline w-4 h-4 text-sky-600 mx-0.5 -mt-0.5" /> at the bottom of Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-espresso-900 text-gold-300 text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span className="pt-0.5 leading-snug">
                      Scroll down and tap{' '}
                      <b className="inline-flex items-center gap-1">
                        Add to Home Screen <PlusSquare className="inline w-4 h-4 text-espresso-800" />
                      </b>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-espresso-900 text-gold-300 text-xs font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span className="pt-0.5 leading-snug">
                      Tap <b>Add</b> in the top-right corner — done!
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3.5 text-sm text-espresso-800">
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-espresso-900 text-gold-300 text-xs font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span className="pt-0.5 leading-snug">
                      Click the browser menu{' '}
                      <MoreVertical className="inline w-4 h-4 text-espresso-700 mx-0.5 -mt-0.5" /> (top-right) or the install icon{' '}
                      <Download className="inline w-4 h-4 text-caramel-700 mx-0.5 -mt-0.5" /> in the address bar.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-espresso-900 text-gold-300 text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span className="pt-0.5 leading-snug">
                      Choose <b>Install NEXORA CAFE</b> or <b>Add to Home screen</b>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                    <span className="pt-0.5 leading-snug">
                      Launch straight from your phone or desktop like an app!
                    </span>
                  </li>
                </ol>
              )}

              <div className="pt-2 flex items-center gap-2 text-[11px] text-espresso-500 justify-center">
                <Smartphone className="w-3.5 h-3.5" />
                <span>Works on Android, iPhone, Tablet & Desktop</span>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-3 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-sm font-semibold transition"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </InstallContext.Provider>
  );
}

export function useInstall() {
  const ctx = useContext(InstallContext);
  if (!ctx) throw new Error('useInstall must be used inside InstallProvider');
  return ctx;
}
