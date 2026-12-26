import { useEffect, useId, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface CameraQrScannerProps {
  active: boolean;
  onDetected: (code: string) => void;
  onError: (msg: string) => void;
}

/**
 * Safe React 19 StrictMode-proof wrapper around html5-qrcode.
 * Prevents duplicate stacked video feeds and stops camera tracks cleanly on unmount or scan completion.
 */
export function CameraQrScanner({ active, onDetected, onError }: CameraQrScannerProps) {
  const rawId = useId();
  const containerId = `qr-reader-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const handledRef = useRef(false);

  // Store latest callbacks in refs so starting/stopping never retriggers on parent re-renders.
  const onDetectedRef = useRef(onDetected);
  const onErrorRef = useRef(onError);
  onDetectedRef.current = onDetected;
  onErrorRef.current = onError;

  useEffect(() => {
    const el = containerRef.current;
    if (!active || !el) return;

    handledRef.current = false;
    el.innerHTML = '';

    const qr = new Html5Qrcode(containerId);
    let cancelled = false;
    let started = false;

    const startPromise = qr
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (cancelled || handledRef.current) return;
          handledRef.current = true;
          onDetectedRef.current(decodedText);
        },
        () => {
          // Ignore normal per-frame misses while aiming at a QR code.
        }
      )
      .then(() => {
        started = true;
        // React StrictMode may unmount while getUserMedia is still resolving.
        if (cancelled) {
          return qr.stop().catch(() => {}).finally(() => {
            qr.clear();
            el.innerHTML = '';
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          onErrorRef.current('Camera unavailable or permission denied. Use manual code entry below.');
        }
      });

    return () => {
      cancelled = true;
      void startPromise.finally(() => {
        if (started && qr.isScanning) {
          qr.stop()
            .catch(() => {})
            .finally(() => {
              qr.clear();
              el.innerHTML = '';
            });
        } else {
          el.innerHTML = '';
        }
      });
    };
  }, [active, containerId]);

  if (!active) return null;

  return (
    <div
      ref={containerRef}
      id={containerId}
      className="camera-box"
      aria-label="Camera QR code scanner"
    />
  );
}
