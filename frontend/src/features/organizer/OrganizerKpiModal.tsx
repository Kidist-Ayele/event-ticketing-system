import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ProgressBar } from '../../components/ui/ProgressAndEmpty';
import { formatMoney } from '../../lib/format';
import type { EventWithStats } from '../../types/api';

export type KpiMetric = 'revenue' | 'sold' | 'checkin' | 'published';

interface OrganizerKpiModalProps {
  metric: KpiMetric | null;
  events: EventWithStats[];
  onClose: () => void;
}

const TITLES: Record<KpiMetric, string> = {
  revenue: 'Revenue Breakdown',
  sold: 'Ticket Sales by Screening',
  checkin: 'Check-In Attendance',
  published: 'Published & Draft Screenings',
};

export function OrganizerKpiModal({ metric, events, onClose }: OrganizerKpiModalProps) {
  if (!metric) return null;

  const totalRevenue = events.reduce((s, e) => s + e.revenue_cents, 0);
  const sorted = [...events].sort((a, b) => {
    if (metric === 'revenue') return b.revenue_cents - a.revenue_cents;
    if (metric === 'sold') return b.sold_count - a.sold_count;
    if (metric === 'checkin') {
      const ra = a.sold_count > 0 ? a.checked_in_count / a.sold_count : 0;
      const rb = b.sold_count > 0 ? b.checked_in_count / b.sold_count : 0;
      return rb - ra;
    }
    return a.status === b.status ? 0 : a.status === 'published' ? -1 : 1;
  });

  return (
    <Modal open={Boolean(metric)} onClose={onClose} title={TITLES[metric]} maxWidth={540}>
      {sorted.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
          No screenings created yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {sorted.map((ev) => {
            const pctRevenue = totalRevenue > 0 ? Math.round((ev.revenue_cents / totalRevenue) * 100) : 0;
            const checkInPct = ev.sold_count > 0 ? Math.round((ev.checked_in_count / ev.sold_count) * 100) : 0;

            return (
              <div
                key={ev.id}
                style={{
                  background: 'var(--color-surface-container)',
                  border: '1px solid var(--color-outline-variant)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.9rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{ev.title}</div>
                  {metric === 'revenue' && (
                    <span className="font-mono" style={{ color: 'var(--color-primary)', fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap' }}>
                      {formatMoney(ev.revenue_cents, ev.currency)}
                    </span>
                  )}
                  {metric === 'sold' && (
                    <span className="font-mono" style={{ fontWeight: 600, fontSize: '0.86rem', whiteSpace: 'nowrap' }}>
                      {ev.sold_count} / {ev.capacity}
                    </span>
                  )}
                  {metric === 'checkin' && (
                    <span className="font-mono" style={{ color: 'var(--color-success)', fontWeight: 600, fontSize: '0.86rem', whiteSpace: 'nowrap' }}>
                      {checkInPct}% ({ev.checked_in_count}/{ev.sold_count})
                    </span>
                  )}
                  {metric === 'published' && (
                    <Badge tone={ev.status === 'published' ? 'success' : 'neutral'}>{ev.status}</Badge>
                  )}
                </div>

                {metric === 'revenue' && (
                  <>
                    <ProgressBar value={ev.revenue_cents} max={Math.max(1, totalRevenue)} tone="amber" />
                    <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                      {pctRevenue}% of total revenue · {ev.sold_count} sold
                    </span>
                  </>
                )}
                {metric === 'sold' && (
                  <>
                    <ProgressBar value={ev.sold_count} max={ev.capacity} tone="amber" />
                    <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                      {ev.remaining} tickets remaining · {ev.venue}
                    </span>
                  </>
                )}
                {metric === 'checkin' && (
                  <>
                    <ProgressBar value={ev.checked_in_count} max={Math.max(1, ev.sold_count)} tone="success" />
                    <span style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                      {ev.sold_count - ev.checked_in_count} ticket(s) not yet scanned
                    </span>
                  </>
                )}
                {metric === 'published' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                      {ev.venue} · {formatMoney(ev.price_cents, ev.currency)}
                    </span>
                    <Link to={`/organizer/events/${ev.id}`} onClick={onClose}>
                      <Button variant="outline" size="sm">Open</Button>
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
