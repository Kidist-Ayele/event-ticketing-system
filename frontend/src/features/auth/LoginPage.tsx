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

function safeRedirectForRole(from: string | undefined, role: Role): string {
  if (!from) return defaultHomeForRole(role);
  if (from.startsWith('/organizer') && role !== 'organizer') return defaultHomeForRole(role);
  if (from.startsWith('/staff') && role !== 'staff') return defaultHomeForRole(role);
  if (from.startsWith('/my-tickets') && role !== 'attendee') return defaultHomeForRole(role);
  return from;
}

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
      navigate(safeRedirectForRole(from, user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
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
      </form>
    </AuthLayout>
  );
}
