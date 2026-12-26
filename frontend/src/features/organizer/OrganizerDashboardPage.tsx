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
import { formatDateTime, formatMoney } from '../../lib/format';
import type { EventWithStats } from '../../types/api';
import './Organizer.css';

export function OrganizerDashboardPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ events: EventWithStats[] }>('/organizer/events')
      .then((res) => setEvents(res.events))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load studio', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const totalRevenue = events.reduce((sum, e) => sum + e.revenue_cents, 0);
  const totalSold = events.reduce((sum, e) => sum + e.sold_count, 0);
  const totalCheckedIn = events.reduce((sum, e) => sum + e.checked_in_count, 0);
  const publishedCount = events.filter((e) => e.status === 'published').length;
  const checkInRate = totalSold > 0 ? Math.round((totalCheckedIn / totalSold) * 100) : 0;

  return (
    <div className="page-shell">
      <Navbar />
      <main className="container" style={{ paddingTop: '2.5rem', paddingBottom: '3rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 className="font-display" style={{ margin: '0 0 0.3rem', fontSize: 'clamp(1.9rem, 3.6vw, 2.6rem)' }}>
              Organizer Studio
            </h1>
            <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
              Track live sales, admission progress, and assigned door staff.
            </p>
          </div>
          <Link to="/organizer/events/new">
            <Button>
              <Icon name="add" size={18} />
              New Screening
            </Button>
          </Link>
        </div>

        <section className="kpi-grid" aria-label="Studio KPIs">
          <div className="kpi-card">
            <div className="kpi-label">Total Revenue</div>
            <div className="kpi-value font-mono" style={{ color: 'var(--color-primary)' }}>
              {formatMoney(totalRevenue, 'ETB')}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Tickets Sold</div>
            <div className="kpi-value font-mono">{totalSold.toLocaleString()}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Check-in Rate</div>
            <div className="kpi-value font-mono">{checkInRate}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Published</div>
            <div className="kpi-value font-mono">{publishedCount}</div>
          </div>
        </section>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 96, borderRadius: 'var(--radius-lg)' }} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon="theaters"
            title="No screenings yet"
            description="Create your first screening draft, set price and hall capacity, then publish when ready."
            action={
              <Link to="/organizer/events/new">
                <Button>Create Screening</Button>
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {events.map((ev) => (
              <article key={ev.id} className="org-row">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                    <Badge tone={ev.status === 'published' ? 'success' : 'neutral'}>{ev.status}</Badge>
                    <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      {formatMoney(ev.price_cents, ev.currency)}
                    </span>
                  </div>
                  <h2 className="font-display" style={{ margin: '0 0 0.2rem', fontSize: '1.18rem' }}>
                    {ev.title}
                  </h2>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                    {ev.venue} · {formatDateTime(ev.starts_at)}
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                    <span>Sold / Capacity</span>
                    <span className="font-mono">{ev.sold_count} / {ev.capacity}</span>
                  </div>
                  <ProgressBar value={ev.sold_count} max={ev.capacity} tone="amber" />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                    <span>Checked-in / Sold</span>
                    <span className="font-mono">{ev.checked_in_count} / {ev.sold_count}</span>
                  </div>
                  <ProgressBar value={ev.checked_in_count} max={Math.max(1, ev.sold_count)} tone="success" />
                </div>

                <Link to={`/organizer/events/${ev.id}`}>
                  <Button variant="outline" size="sm">
                    Manage
                    <Icon name="chevron_right" size={16} />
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
