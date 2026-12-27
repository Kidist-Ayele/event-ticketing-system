import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SubPageHeader } from '../../components/layout/SubPageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState, ProgressBar } from '../../components/ui/ProgressAndEmpty';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatMoney, getCategoryLabel, getPosterUrl } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import { CheckoutPanel } from './CheckoutPanel';
import './Events.css';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvent = useCallback(() => {
    if (!id) return;
    apiFetch<EventItem>(`/events/${id}`)
      .then((data) => {
        setEvent(data);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Screening not found'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  return (
    <div>
      <SubPageHeader
        backTo="/events"
        backLabel="Back to Screenings"
        rightSlot={
          user?.role === 'staff' ? (
            <Link to="/staff">
              <Button variant="outline" size="sm">Door Staff</Button>
            </Link>
          ) : user?.role === 'organizer' ? (
            <Link to="/organizer">
              <Button variant="outline" size="sm">Studio</Button>
            </Link>
          ) : (
            <Link to="/my-tickets">
              <Button variant="outline" size="sm">My Tickets</Button>
            </Link>
          )
        }
      />

      <main className="container" style={{ paddingTop: '2.25rem', paddingBottom: '4rem' }}>
        {loading ? (
          <div className="skeleton" style={{ height: 420, borderRadius: 'var(--radius-xl)' }} />
        ) : error || !event ? (
          <EmptyState
            icon="error"
            title="Screening unavailable"
            description={error || 'This screening may be a draft or no longer exists.'}
            action={
              <Link to="/events">
                <Button>Back to Screenings</Button>
              </Link>
            }
          />
        ) : (
          <div className="event-detail-grid">
            <div>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Badge tone={event.category === 'football' ? 'success' : 'amber'}>
                  {getCategoryLabel(event.category)}
                </Badge>
                {event.remaining === 0 && <Badge tone="error">Sold Out</Badge>}
              </div>

              <h1 className="font-display" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.75rem)', margin: '0 0 0.75rem', lineHeight: 1.15 }}>
                {event.title}
              </h1>
              <p style={{ margin: '0 0 1.5rem', color: 'var(--color-text-muted)', fontSize: '1rem', lineHeight: 1.65 }}>
                {event.description || 'General admission screening. Doors open 30 minutes before start time.'}
              </p>

              <img
                src={getPosterUrl(event.poster_url, event.category)}
                alt={event.title}
                style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 'var(--radius-xl)', border: '1px solid var(--color-outline-variant)' }}
              />

              <div className="meta-grid">
                <div className="meta-box">
                  <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Date &amp; Time</span>
                  <div style={{ marginTop: '0.25rem', fontWeight: 600, fontSize: '0.92rem' }}>{formatDateTime(event.starts_at)}</div>
                </div>
                <div className="meta-box">
                  <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Hall</span>
                  <div style={{ marginTop: '0.25rem', fontWeight: 600, fontSize: '0.92rem' }}>{event.venue}</div>
                </div>
                <div className="meta-box">
                  <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Price</span>
                  <div className="font-mono" style={{ marginTop: '0.25rem', fontWeight: 600, fontSize: '0.92rem' }}>{formatMoney(event.price_cents, event.currency)}</div>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--color-text-muted)', marginBottom: '0.4rem' }}>
                  <span>Hall capacity</span>
                  <span className="font-mono">{event.sold_count} / {event.capacity} sold</span>
                </div>
                <ProgressBar value={event.sold_count} max={event.capacity} />
              </div>
            </div>

            <CheckoutPanel event={event} onStockChanged={loadEvent} />
          </div>
        )}
      </main>
    </div>
  );
}
