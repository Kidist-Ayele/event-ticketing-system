import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { useToast } from '../../components/ui/Toast';
import { ApiError, apiFetch } from '../../lib/api';
import { createIdempotencyKey, formatMoney } from '../../lib/format';
import type { EventItem, PurchaseResponse } from '../../types/api';
import { useAuth } from '../auth/AuthContext';

interface CheckoutPanelProps {
  event: EventItem;
  onStockChanged: () => void;
}

export function CheckoutPanel({ event, onStockChanged }: CheckoutPanelProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [quantity, setQuantity] = useState(1);
  const [simulate, setSimulate] = useState<'succeed' | 'fail'>('succeed');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<PurchaseResponse | null>(null);
  const idemKeyRef = useRef<string>(createIdempotencyKey());

  const maxQty = Math.min(10, event.remaining);
  const soldOut = event.remaining === 0;
  const eventPassed = new Date(event.starts_at).getTime() <= Date.now();
  const totalCents = event.price_cents * quantity;

  const handleCheckout = async () => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await apiFetch<PurchaseResponse>(`/events/${event.id}/orders`, {
        method: 'POST',
        headers: { 'Idempotency-Key': idemKeyRef.current },
        body: JSON.stringify({ quantity, simulate_payment: simulate }),
      });
      setReceipt(res);
      idemKeyRef.current = createIdempotencyKey();
      showToast(`${res.tickets.length} QR pass(es) added to your wallet!`, 'success');
      onStockChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setErrorMsg('Simulated payment was declined. No seats were reserved and you were not charged.');
        idemKeyRef.current = createIdempotencyKey();
      } else if (err instanceof ApiError && err.status === 409) {
        setErrorMsg(err.message || 'Not enough seats left — someone just grabbed them! Availability refreshed.');
        idemKeyRef.current = createIdempotencyKey();
        onStockChanged();
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Checkout failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <aside className="checkout-card">
        <Badge tone="success">Payment Confirmed</Badge>
        <h2 className="font-display" style={{ margin: '0.8rem 0 0.4rem', fontSize: '1.5rem' }}>
          You're in!
        </h2>
        <p style={{ margin: '0 0 1.25rem', color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
          Issued {receipt.tickets.length} unique QR pass(es) for{' '}
          <strong className="font-mono">{formatMoney(receipt.order.total_cents, event.currency)}</strong>.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '1.35rem' }}>
          {receipt.tickets.map((t) => (
            <div
              key={t.id}
              className="font-mono"
              style={{
                background: 'var(--color-surface-container)',
                border: '1px solid var(--color-outline-variant)',
                borderRadius: 'var(--radius-md)',
                padding: '0.55rem 0.85rem',
                fontSize: '0.86rem',
                color: 'var(--color-primary)',
              }}
            >
              {t.code}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <Link to="/my-tickets">
            <Button fullWidth size="lg">
              <Icon name="confirmation_number" size={18} />
              Open My Tickets
            </Button>
          </Link>
          <Button variant="ghost" fullWidth onClick={() => setReceipt(null)}>
            Buy more tickets
          </Button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="checkout-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1.25rem' }}>
        <span className="font-mono" style={{ fontSize: '1.55rem', fontWeight: 600 }}>
          {formatMoney(event.price_cents, event.currency)}
        </span>
        <span style={{ fontSize: '0.84rem', color: eventPassed || soldOut ? '#fca5a5' : 'var(--color-text-muted)' }}>
          {eventPassed ? 'Screening Ended' : soldOut ? 'Sold Out' : `${event.remaining} seats left`}
        </span>
      </div>

      {eventPassed ? (
        <Button fullWidth size="lg" disabled>Sales Closed — Event Ended</Button>
      ) : !user ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Sign in with an attendee account to reserve your QR pass.
          </p>
          <Link to="/login" state={{ from: `/events/${event.id}` }}>
            <Button fullWidth size="lg">Sign In to Book</Button>
          </Link>
        </div>
      ) : user.role !== 'attendee' ? (
        <div style={{ background: 'var(--color-surface-container)', padding: '0.9rem', borderRadius: 'var(--radius-md)', fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
          Signed in as <strong style={{ color: 'var(--color-text)' }}>{user.role}</strong>. Switch to an attendee account to purchase tickets.
        </div>
      ) : soldOut ? (
        <Button fullWidth size="lg" disabled>Sold Out</Button>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Tickets</span>
            <div className="stepper">
              <button type="button" className="stepper-btn" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                <Icon name="remove" size={18} />
              </button>
              <span className="font-mono" style={{ minWidth: 20, textAlign: 'center', fontWeight: 600 }}>{quantity}</span>
              <button type="button" className="stepper-btn" aria-label="Increase quantity" disabled={quantity >= maxQty} onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}>
                <Icon name="add" size={18} />
              </button>
            </div>
          </div>

          <div>
            <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '0.45rem' }}>
              Simulated payment outcome
            </span>
            <div className="sim-toggle">
              <button type="button" className={`sim-option ${simulate === 'succeed' ? 'active-ok' : ''}`} onClick={() => setSimulate('succeed')}>
                Succeed
              </button>
              <button type="button" className={`sim-option ${simulate === 'fail' ? 'active-fail' : ''}`} onClick={() => setSimulate('fail')}>
                Decline / Fail
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="auth-error" role="alert">
              {errorMsg}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--color-outline-variant)', paddingTop: '0.9rem', display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
            <span>Total</span>
            <span className="font-mono">{formatMoney(totalCents, event.currency)}</span>
          </div>

          <Button fullWidth size="lg" loading={submitting} onClick={handleCheckout}>
            {simulate === 'fail' ? 'Simulate Declined Payment' : `Pay ${formatMoney(totalCents, event.currency)}`}
          </Button>
        </div>
      )}
    </aside>
  );
}
