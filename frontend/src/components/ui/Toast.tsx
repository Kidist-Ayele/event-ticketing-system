import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          bottom: '1.25rem',
          right: '1.25rem',
          zIndex: 200,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
          maxWidth: 360,
        }}
      >
        {toasts.map((toast) => {
          const border =
            toast.tone === 'success'
              ? 'var(--color-success)'
              : toast.tone === 'error'
                ? 'var(--color-error)'
                : 'var(--color-primary)';
          const icon =
            toast.tone === 'success'
              ? 'check_circle'
              : toast.tone === 'error'
                ? 'error'
                : 'info';
          return (
            <div
              key={toast.id}
              style={{
                background: 'var(--color-surface-high)',
                border: `1px solid ${border}`,
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem 1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                fontSize: '0.9rem',
                boxShadow: '0 14px 30px rgba(0,0,0,0.45)',
              }}
            >
              <Icon name={icon} size={18} style={{ color: border }} />
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
