import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from './AuthContext';
import { AuthLayout } from './AuthLayout';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(name, email, password);
      showToast(`Welcome to REELORA, ${user.name}!`, 'success');
      navigate('/events', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      mode="register"
      title="Create your account"
      subtitle="Join as an attendee to grab tickets and unlock your 3D QR pass wallet."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {error && <div className="auth-error" role="alert">{error}</div>}

        <InputField
          id="reg-name"
          label="Full name"
          type="text"
          icon="person"
          placeholder="Sara Girma"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <InputField
          id="reg-email"
          label="Email"
          type="email"
          icon="mail"
          placeholder="sara@example.et"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <InputField
          id="reg-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          icon="lock"
          placeholder="Minimum 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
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
          Create Account
        </Button>

        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--color-text-muted)', textAlign: 'center' }}>
          New accounts start as Attendees. Organizer &amp; Door Staff roles are managed by the venue.
        </p>
      </form>
    </AuthLayout>
  );
}
