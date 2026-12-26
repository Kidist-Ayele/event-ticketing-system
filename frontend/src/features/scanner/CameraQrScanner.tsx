import { useEffect, useId, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface CameraQrScannerProps {
  active: boolean;
  onDetected: (code: string) => void;
  onError: (msg: string) => void;
}

export function CameraQrScanner({ active, onDetected, onError }: CameraQrScannerProps) {
  const rawId = useId();
  const containerId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastCodeRef = useRef<string>('');
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!active) return;

    const qr = new Html5Qrcode(containerId);
    scannerRef.current = qr;
    let cancelled = false;

    qr.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 230, height: 230 } },
      (decodedText) => {
        const now = Date.now();
        // Debounce repeated frames from the same QR code so one hold = one scan.
        if (decodedText === lastCodeRef.current && now - lastTimeRef.current < 2500) {
          return;
        }
        lastCodeRef.current = decodedText;
        lastTimeRef.current = now;
        onDetected(decodedText);
      },
      () => {
        // Ignore normal per-frame decode misses while scanning.
      }
    ).catch(() => {
      if (!cancelled) {
        onError('Camera unavailable or permission denied. Use manual code entry below.');
      }
    });

    return () => {
      cancelled = true;
      const instance = scannerRef.current;
      scannerRef.current = null;
      if (instance && instance.isScanning) {
        instance.stop().catch(() => {}).finally(() => instance.clear());
      }
    };
  }, [active, containerId, onDetected, onError]);

  if (!active) return null;

  return <div id={containerId} className="camera-box" aria-label="Camera QR code scanner" />;
}
