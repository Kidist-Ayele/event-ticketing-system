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
    <main className="auth-card" aria-label={title}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '0.5rem' }}>
        <Link to="/" aria-label="REELORA home">
          <Logo size={26} />
        </Link>
        <Link to="/" className="auth-close-link">
          <Icon name="arrow_back" size={16} />
          Back to Home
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
      <p style={{ margin: '0 0 1.35rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
        {subtitle}
      </p>

      {children}
    </main>
  );
}
