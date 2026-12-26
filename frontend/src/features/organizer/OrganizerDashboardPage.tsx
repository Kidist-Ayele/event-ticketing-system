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
import { formatDateTime, formatMoney, getCategoryLabel, getPosterUrl } from '../../lib/format';
import type { EventWithStats } from '../../types/api';
import { OrganizerKpiModal, type KpiMetric } from './OrganizerKpiModal';
import './Organizer.css';

export function OrganizerDashboardPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [openMetric, setOpenMetric] = useState<KpiMetric | null>(null);

  useEffect(() => {
    apiFetch<{ events: EventWithStats[] }>('/organizer/events')
      .then((res) => setEvents(res.events))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Failed to load studio', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const totalRevenue = events.reduce((sum, e) => sum + e.revenue_cents, 0);
  const totalSold = events.reduce((sum, e) => sum + e.sold_count, 0);
  const totalCapacity = events.reduce((sum, e) => sum + e.capacity, 0);
  const totalCheckedIn = events.reduce((sum, e) => sum + e.checked_in_count, 0);
  const publishedCount = events.filter((e) => e.status === 'published').length;
  const draftCount = events.length - publishedCount;
  const checkInRate = totalSold > 0 ? Math.round((totalCheckedIn / totalSold) * 100) : 0;

  const visibleEvents =
    statusFilter === 'all' ? events : events.filter((e) => e.status === statusFilter);

  return (
    <div className="page-shell">
      <Navbar />
      <main className="container" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 className="font-display" style={{ margin: '0 0 0.3rem', fontSize: 'clamp(1.9rem, 3.6vw, 2.6rem)' }}>
              Organizer Studio
            </h1>
            <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
              Tap any box below to inspect live revenue, sales, check-ins, or drafts.
            </p>
          </div>
          <Link to="/organizer/events/new">
            <Button>
              <Icon name="add" size={18} />
              New Screening
            </Button>
          </Link>
        </div>

        <section className="kpi-grid" aria-label="Interactive studio metrics">
          <button type="button" className="kpi-card" onClick={() => setOpenMetric('revenue')}>
            <div className="kpi-card-top">
              <span className="kpi-label">Total Revenue</span>
              <span className="kpi-icon-badge"><Icon name="payments" size={20} /></span>
            </div>
            <div className="kpi-value font-mono" style={{ color: 'var(--color-primary)' }}>
              {formatMoney(totalRevenue, 'ETB')}
            </div>
            <span className="kpi-foot">View breakdown <Icon name="arrow_forward" size={14} /></span>
          </button>

          <button type="button" className="kpi-card" onClick={() => setOpenMetric('sold')}>
            <div className="kpi-card-top">
              <span className="kpi-label">Tickets Sold</span>
              <span className="kpi-icon-badge"><Icon name="confirmation_number" size={20} /></span>
            </div>
            <div className="kpi-value font-mono">{totalSold.toLocaleString()}</div>
            <ProgressBar value={totalSold} max={Math.max(1, totalCapacity)} tone="amber" height={5} />
            <span className="kpi-foot">{totalCapacity - totalSold} seats remaining <Icon name="arrow_forward" size={14} /></span>
          </button>

          <button type="button" className="kpi-card" onClick={() => setOpenMetric('checkin')}>
            <div className="kpi-card-top">
              <span className="kpi-label">Check-in Rate</span>
              <span className="kpi-icon-badge is-green"><Icon name="qr_code_scanner" size={20} /></span>
            </div>
            <div className="kpi-value font-mono">{checkInRate}%</div>
            <ProgressBar value={totalCheckedIn} max={Math.max(1, totalSold)} tone="success" height={5} />
            <span className="kpi-foot" style={{ color: 'var(--color-success)' }}>
              {totalCheckedIn} scanned at doors <Icon name="arrow_forward" size={14} />
            </span>
          </button>

          <button type="button" className="kpi-card" onClick={() => setOpenMetric('published')}>
            <div className="kpi-card-top">
              <span className="kpi-label">Published</span>
              <span className="kpi-icon-badge"><Icon name="theaters" size={20} /></span>
            </div>
            <div className="kpi-value font-mono">{publishedCount}</div>
            <span className="kpi-foot">{draftCount} draft(s) ready <Icon name="arrow_forward" size={14} /></span>
          </button>
        </section>

        <div className="org-filter-bar">
          <div className="filter-pills" style={{ marginBottom: 0 }}>
            {(['all', 'published', 'draft'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`filter-pill ${statusFilter === tab ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab)}
              >
                {tab === 'all' ? `All (${events.length})` : tab === 'published' ? `Published (${publishedCount})` : `Drafts (${draftCount})`}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 112, borderRadius: 18 }} />
            ))}
          </div>
        ) : visibleEvents.length === 0 ? (
          <EmptyState
            icon="theaters"
            title={statusFilter === 'all' ? 'No screenings yet' : `No ${statusFilter} screenings`}
            description="Create a screening, set price and hall capacity, then publish when you're ready to sell."
            action={
              <Link to="/organizer/events/new">
                <Button>Create Screening</Button>
              </Link>
            }
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {visibleEvents.map((ev) => (
              <Link key={ev.id} to={`/organizer/events/${ev.id}`} className="org-row">
                <img src={getPosterUrl(ev.poster_url, ev.category)} alt="" className="org-row-thumb" />

                <div className="org-row-cell">
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                    <Badge tone={ev.status === 'published' ? 'success' : 'neutral'}>{ev.status}</Badge>
                    <Badge tone="amber">{getCategoryLabel(ev.category)}</Badge>
                    <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--color-primary)' }}>
                      {formatMoney(ev.price_cents, ev.currency)}
                    </span>
                  </div>
                  <h2 className="font-display" style={{ margin: '0 0 0.2rem', fontSize: '1.16rem' }}>{ev.title}</h2>
                  <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--color-text-muted)' }}>
                    {ev.venue} · {formatDateTime(ev.starts_at)}
                  </p>
                </div>

                <div className="org-row-cell">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                    <span>Sold / Capacity</span>
                    <span className="font-mono">{ev.sold_count} / {ev.capacity}</span>
                  </div>
                  <ProgressBar value={ev.sold_count} max={ev.capacity} tone="amber" />
                </div>

                <div className="org-row-cell">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-muted)', marginBottom: '0.3rem' }}>
                    <span>Checked-in / Sold</span>
                    <span className="font-mono">{ev.checked_in_count} / {ev.sold_count}</span>
                  </div>
                  <ProgressBar value={ev.checked_in_count} max={Math.max(1, ev.sold_count)} tone="success" />
                </div>

                <div className="org-row-action">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-primary)' }}>
                    Manage
                    <Icon name="chevron_right" size={18} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <OrganizerKpiModal
        metric={openMetric}
        events={events}
        onClose={() => setOpenMetric(null)}
      />
      <Footer />
    </div>
  );
}
