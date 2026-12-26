import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { useToast } from '../../components/ui/Toast';
import type { Role } from '../../types/api';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';

function defaultHomeForRole(role: Role): string {
  if (role === 'organizer') return '/organizer';
  if (role === 'staff') return '/staff';
  return '/events';
}

const DEMO_ACCOUNTS = [
  { label: 'Attendee', email: 'attendee@kinetix.et' },
  { label: 'Organizer', email: 'organizer@kinetix.et' },
  { label: 'Door Staff', email: 'usher1@kinetix.et' },
];

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate(from ?? defaultHomeForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
    setError('');
  };

  return (
    <AuthLayout
      mode="login"
      title="Welcome back"
      subtitle="Sign in to book passes, manage screenings, or open the gate scanner."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {error && <div className="auth-error" role="alert">{error}</div>}

        <InputField
          id="login-email"
          label="Email"
          type="email"
          icon="mail"
          placeholder="you@reelora.et"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <InputField
          id="login-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          icon="lock"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}
            >
              <Icon name={showPassword ? 'visibility_off' : 'visibility'} size={18} />
            </button>
          }
        />

        <Button type="submit" fullWidth size="lg" loading={submitting} style={{ marginTop: '0.35rem' }}>
          Sign In
        </Button>

        <div style={{ borderTop: '1px solid var(--color-outline-variant)', paddingTop: '1rem', marginTop: '0.35rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
            Quick fill demo login (password: <code className="font-mono">Password123!</code>):
          </span>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acct) => (
              <button
                key={acct.email}
                type="button"
                className="demo-pill"
                onClick={() => fillDemo(acct.email)}
              >
                {acct.label}
              </button>
            ))}
          </div>
        </div>
      </form>
    </AuthLayout>
  );
}
