import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, ImageUp, SwitchCamera, AlertCircle, ScanLine } from 'lucide-react';
import toast from 'react-hot-toast';

const SCANNER_ELEMENT_ID = 'nexora-qr-reader-box';

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // Ignore audio restrictions
  }
}

export function QrScannerModal({ open, onClose, onScanSuccess }) {
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const scannedRef = useRef(false);
  const [status, setStatus] = useState('starting'); // 'starting' | 'scanning' | 'error'
  const [errorText, setErrorText] = useState('');
  const [cameras, setCameras] = useState([]);
  const [cameraIndex, setCameraIndex] = useState(0);

  const stopScanner = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      await instance.clear();
    } catch {
      // Ignore cleanup errors when unmounting
    }
    scannerRef.current = null;
  };

  useEffect(() => {
    if (!open) {
      stopScanner();
      return undefined;
    }

    scannedRef.current = false;
    let cancelled = false;

    const startCamera = async () => {
      setStatus('starting');
      setErrorText('');

      try {
        await stopScanner();
        // Wait a tick so the container div is mounted cleanly
        await new Promise((r) => setTimeout(r, 80));
        if (cancelled) return;

        const instance = new Html5Qrcode(SCANNER_ELEMENT_ID);
        scannerRef.current = instance;

        const devices = await Html5Qrcode.getCameras().catch(() => []);
        if (!cancelled) setCameras(devices || []);

        const onDecoded = async (decodedText) => {
          if (scannedRef.current) return;
          const clean = String(decodedText || '').trim().toUpperCase();
          if (!clean) return;
          scannedRef.current = true;
          playScanBeep();
          await stopScanner();
          onScanSuccess(clean);
        };

        const config = {
          fps: 12,
          qrbox: { width: 220, height: 220 },
          aspectRatio: 1,
        };

        if (devices && devices.length > 0) {
          // Prefer back/environment camera by default on first open
          let targetIdx = cameraIndex;
          if (cameraIndex === 0 && devices.length > 1) {
            const backIdx = devices.findIndex((d) => /back|rear|environment/i.test(d.label || ''));
            if (backIdx >= 0) targetIdx = backIdx;
          }
          const deviceId = devices[targetIdx % devices.length].id;
          await instance.start(deviceId, config, onDecoded, () => {});
        } else {
          await instance.start({ facingMode: 'environment' }, config, onDecoded, () => {});
        }

        if (!cancelled) setStatus('scanning');
      } catch (err) {
        if (cancelled) return;
        const msg = err?.message || String(err);
        setStatus('error');
        if (/permission|denied|notallowed/i.test(msg)) {
          setErrorText(
            'Camera permission was denied. Please allow camera access in your browser settings, or upload a QR image below.'
          );
        } else if (/notfound|no camera|device/i.test(msg)) {
          setErrorText(
            'No camera detected on this device. You can upload a photo/screenshot of the customer QR code instead.'
          );
        } else {
          setErrorText(
            'Could not start camera scanner. Make sure you are on localhost or HTTPS, or upload a QR image below.'
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, cameraIndex]);

  const handleSwitchCamera = () => {
    if (cameras.length < 2) return;
    setCameraIndex((prev) => (prev + 1) % cameras.length);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      let instance = scannerRef.current;
      if (!instance) {
        instance = new Html5Qrcode(SCANNER_ELEMENT_ID);
        scannerRef.current = instance;
      } else if (instance.isScanning) {
        await instance.stop();
      }
      const decodedText = await instance.scanFile(file, true);
      const clean = String(decodedText || '').trim().toUpperCase();
      if (!clean) {
        toast.error('No readable QR code found in this image.');
        return;
      }
      playScanBeep();
      await stopScanner();
      onScanSuccess(clean);
    } catch {
      toast.error('Could not detect a valid QR code in that image.');
      // Restart camera if available
      if (status !== 'error') {
        setCameraIndex((i) => i);
      }
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/80 backdrop-blur-sm p-4">
      <div className="bg-cream-50 border border-cream-300 rounded-3xl max-w-md w-full overflow-hidden shadow-luxe relative">
        {/* Header */}
        <div className="bg-espresso-950 text-cream-50 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gold-500/20 border border-gold-300/40 flex items-center justify-center">
              <Camera className="w-4 h-4 text-gold-300" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-semibold leading-tight">Scan Customer QR</h3>
              <p className="text-[11px] text-cream-300/80">Point camera at guest&apos;s reward QR</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopScanner();
              onClose();
            }}
            className="p-2 rounded-full text-cream-200 hover:bg-cream-50/10 transition"
            aria-label="Close scanner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="p-5">
          <div className="relative rounded-2xl overflow-hidden bg-espresso-950 border-2 border-caramel-400/70 min-h-[280px] flex items-center justify-center">
            <div id={SCANNER_ELEMENT_ID} className="w-full h-full" />

            {/* Decorative gold corner guides */}
            {status === 'scanning' && (
              <div className="pointer-events-none absolute inset-6 flex items-center justify-center">
                <div className="relative w-52 h-52">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-gold-300 rounded-tl-lg" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-gold-300 rounded-tr-lg" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-gold-300 rounded-bl-lg" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-gold-300 rounded-br-lg" />
                </div>
              </div>
            )}

            {status === 'starting' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-espresso-950/90 text-cream-100">
                <ScanLine className="w-8 h-8 text-gold-300 animate-pulse" />
                <p className="text-xs font-medium">Starting camera...</p>
              </div>
            )}

            {status === 'error' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-2.5 bg-espresso-950/95 text-cream-100 p-5">
                <AlertCircle className="w-9 h-9 text-amber-300" />
                <p className="text-xs text-cream-200 leading-relaxed">{errorText}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {cameras.length > 1 && status === 'scanning' && (
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-cream-300 bg-white hover:bg-cream-200 text-espresso-800 text-xs font-semibold transition"
              >
                <SwitchCamera className="w-4 h-4 text-caramel-700" />
                Switch Camera
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-espresso-900 hover:bg-espresso-800 text-cream-50 text-xs font-semibold transition"
            >
              <ImageUp className="w-4 h-4 text-gold-300" />
              Scan QR from Image
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          <p className="text-[11px] text-center text-espresso-500 mt-3">
            Auto-verifies as soon as the coupon QR is detected.
          </p>
        </div>
      </div>
    </div>
  );
}
