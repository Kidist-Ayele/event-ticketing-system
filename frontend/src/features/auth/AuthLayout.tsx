import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { Logo } from '../../components/ui/Logo';
import './Auth.css';

interface AuthLayoutProps {
  mode: 'login' | 'register';
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthLayout({ mode, title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-visual">
        <img
          src="/images/auth-auditorium.jpg"
          alt="Velvet cinema auditorium with warm amber lights"
          className="auth-visual-img"
        />
        <div className="auth-visual-scrim" aria-hidden="true" />
        <Link to="/" style={{ position: 'relative', zIndex: 2, width: 'fit-content' }}>
          <Logo size={32} />
        </Link>
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 420 }}>
          <h2 className="font-display" style={{ fontSize: '2.4rem', lineHeight: 1.12, margin: '0 0 0.75rem' }}>
            Velvet seats. Big screens. Instant QR passes.
          </h2>
          <p style={{ margin: '0 0 1rem', color: 'var(--color-text-muted)', fontSize: '0.98rem' }}>
            Book movie premieres, live Champions League watch parties, and midnight marathons across Addis Ababa.
          </p>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-primary)', fontSize: '0.88rem', fontWeight: 600 }}>
            <Icon name="location_on" size={18} />
            Addis Ababa · Ethiopia
          </span>
        </div>
      </aside>

      <main className="auth-panel">
        <div className="auth-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <Link to="/" aria-label="Back to home">
              <Logo size={26} />
            </Link>
            <Link to="/events" style={{ fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
              Browse screenings →
            </Link>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <Link to="/login" className={`auth-tab ${mode === 'login' ? 'active' : ''}`} role="tab" aria-selected={mode === 'login'}>
              Sign In
            </Link>
            <Link to="/register" className={`auth-tab ${mode === 'register' ? 'active' : ''}`} role="tab" aria-selected={mode === 'register'}>
              Register
            </Link>
          </div>

          <h1 className="font-display" style={{ margin: '0 0 0.3rem', fontSize: '1.65rem' }}>
            {title}
          </h1>
          <p style={{ margin: '0 0 1.4rem', color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
            {subtitle}
          </p>

          {children}
        </div>
      </main>
    </div>
  );
}
