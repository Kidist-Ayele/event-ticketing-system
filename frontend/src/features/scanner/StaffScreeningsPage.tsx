import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { Navbar } from '../../components/layout/Navbar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { EmptyState, ProgressBar } from '../../components/ui/ProgressAndEmpty';
import { useToast } from '../../components/ui/Toast';
import { apiFetch } from '../../lib/api';
import { formatDateTime, getCategoryLabel } from '../../lib/format';
import type { StaffEvent } from '../../types/api';

export function StaffScreeningsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<StaffEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ events: StaffEvent[] }>('/staff/events')
      .then((res) => setEvents(res.events))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load assigned screenings', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <div className="page-shell">
      <Navbar />
      <main className="container" style={{ paddingTop: '2.5rem', paddingBottom: '3rem', maxWidth: 920 }}>
        <h1 className="font-display" style={{ margin: '0 0 0.35rem', fontSize: 'clamp(1.9rem, 3.6vw, 2.5rem)' }}>
          Assigned Screenings
        </h1>
        <p style={{ margin: '0 0 2rem', color: 'var(--color-text-muted)' }}>
          Select your hall to open the live QR gate scanner.
        </p>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2].map((n) => (
              <div key={n} className="skeleton" style={{ height: 120, borderRadius: 'var(--radius-xl)' }} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon="badge"
            title="No screenings assigned"
            description="Ask an organizer to assign you to a screening hall before scanning tickets."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {events.map((ev) => (
              <article
                key={ev.id}
                style={{
                  background: 'var(--color-surface-low)',
                  border: '1px solid var(--color-outline-variant)',
                  borderRadius: 'var(--radius-xl)',
                  padding: '1.4rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1.25rem',
                }}
              >
                <div style={{ flex: '1 1 260px' }}>
                  <Badge tone={ev.category === 'football' ? 'success' : 'amber'}>
                    {getCategoryLabel(ev.category)}
                  </Badge>
                  <h2 className="font-display" style={{ margin: '0.55rem 0 0.25rem', fontSize: '1.3rem' }}>
                    {ev.title}
                  </h2>
                  <p style={{ margin: '0 0 0.85rem', fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                    {ev.venue} · {formatDateTime(ev.starts_at)}
                  </p>
                  <div style={{ maxWidth: 320 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                      <span>Admitted</span>
                      <span className="font-mono">{ev.checked_in_count} / {ev.sold_count}</span>
                    </div>
                    <ProgressBar value={ev.checked_in_count} max={Math.max(1, ev.sold_count)} tone="success" />
                  </div>
                </div>

                <Link to={`/staff/events/${ev.id}/scan`}>
                  <Button size="lg">
                    <Icon name="qr_code_scanner" size={18} />
                    Scan Gate
                  </Button>
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
