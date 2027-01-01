import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { X, Download, Copy, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { NexoraLogo } from './NexoraLogo';

export function QrCodeModal({ open, onClose, url }) {
  const canvasWrapRef = useRef(null);
  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Registration link copied!');
    } catch {
      toast.error('Could not copy link.');
    }
  };

  const handleDownload = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = 'nexora-cafe-qr-register.png';
    link.click();
    toast.success('QR code PNG downloaded!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/70 backdrop-blur-sm p-4">
      <div className="bg-cream-50 border border-cream-300 rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-luxe relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-espresso-700 hover:bg-cream-200 transition no-print"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="flex justify-center mb-3">
            <NexoraLogo variant="dark" size="sm" showSubtitle />
          </div>
          <h3 className="font-serif text-2xl font-semibold text-espresso-900">
            Scan & Win Table Tent QR
          </h3>
          <p className="text-sm text-espresso-600 mt-1">
            Print this QR code and place it on cafe tables or counters.
          </p>

          <div
            ref={canvasWrapRef}
            className="mt-5 inline-flex flex-col items-center p-5 bg-white rounded-2xl border-2 border-caramel-300/70 shadow-soft"
          >
            <QRCodeCanvas
              value={url}
              size={200}
              level="H"
              includeMargin
              fgColor="#1E130D"
              bgColor="#FFFFFF"
            />
            <p className="font-serif text-sm font-semibold text-espresso-900 mt-2">
              Unlock Your Coffee Surprise
            </p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-caramel-700">
              Spin & Win up to 10% OFF
            </p>
          </div>

          <div className="mt-4 px-3 py-2 bg-cream-200/70 rounded-xl text-xs text-espresso-700 break-all font-mono">
            {url}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 no-print">
            <button
              onClick={handleCopy}
              className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border border-cream-300 hover:bg-cream-200 text-espresso-800 text-xs font-medium transition"
            >
              <Copy className="w-4 h-4" />
              Copy URL
            </button>
            <button
              onClick={handleDownload}
              className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-xs font-medium transition"
            >
              <Download className="w-4 h-4" />
              Save PNG
            </button>
            <button
              onClick={() => window.print()}
              className="flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl bg-caramel-600 hover:bg-caramel-700 text-white text-xs font-medium transition"
            >
              <Printer className="w-4 h-4" />
              Print Card
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
