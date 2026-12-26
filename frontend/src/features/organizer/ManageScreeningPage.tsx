import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SubPageHeader } from '../../components/layout/SubPageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { EmptyState, ProgressBar } from '../../components/ui/ProgressAndEmpty';
import { useToast } from '../../components/ui/Toast';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatMoney, formatTime } from '../../lib/format';
import type { CheckInLog, OrganizerEventDetail, User } from '../../types/api';
import { StaffAssignmentPanel } from './StaffAssignmentPanel';
import './Organizer.css';

export function ManageScreeningPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [detail, setDetail] = useState<OrganizerEventDetail | null>(null);
  const [availableStaff, setAvailableStaff] = useState<User[]>([]);
  const [logs, setLogs] = useState<CheckInLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);

  const loadAll = useCallback(() => {
    if (!id) return;
    Promise.all([
      apiFetch<OrganizerEventDetail>(`/organizer/events/${id}`),
      apiFetch<{ staff: User[] }>('/organizer/staff'),
      apiFetch<{ check_ins: CheckInLog[] }>(`/organizer/events/${id}/check-ins`),
    ])
      .then(([d, s, l]) => {
        setDetail(d);
        setAvailableStaff(s.staff);
        setLogs(l.check_ins);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load screening', 'error'))
      .finally(() => setLoading(false));
  }, [id, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const publish = async () => {
    if (!id) return;
    setPublishing(true);
    try {
      await apiFetch(`/organizer/events/${id}/publish`, { method: 'POST' });
      showToast('Screening is now published!', 'success');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const unpublish = async () => {
    if (!id) return;
    setPublishing(true);
    try {
      await apiFetch(`/organizer/events/${id}/unpublish`, { method: 'POST' });
      setConfirmUnpublish(false);
      showToast('Screening moved back to Draft.', 'info');
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot unpublish screening', 'error');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div>
      <SubPageHeader
        backTo="/organizer"
        backLabel="Back to Studio"
        rightSlot={
          id ? (
            <Link to={`/organizer/events/${id}/edit`}>
              <Button variant="outline" size="sm">Edit</Button>
            </Link>
          ) : null
        }
      />

      <main className="container" style={{ paddingTop: '2.25rem', paddingBottom: '4rem' }}>
        {loading ? (
          <div className="skeleton" style={{ height: 320, borderRadius: 'var(--radius-xl)' }} />
        ) : !detail ? (
          <EmptyState icon="lock" title="Screening unavailable" description="You may not own this screening or it doesn't exist." />
        ) : (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: '1rem', marginBottom: '2rem' }}>
              <div>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Badge tone={detail.status === 'published' ? 'success' : 'neutral'}>{detail.status}</Badge>
                  <span className="font-mono" style={{ fontSize: '0.84rem', color: 'var(--color-primary)' }}>
                    {formatMoney(detail.revenue_cents, detail.currency)} revenue
                  </span>
                </div>
                <h1 className="font-display" style={{ margin: '0 0 0.25rem', fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)' }}>
                  {detail.title}
                </h1>
                <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
                  {detail.venue} · {formatDateTime(detail.starts_at)}
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                <Button variant="outline" size="sm" onClick={loadAll}>
                  <Icon name="refresh" size={16} />
                  Refresh
                </Button>
                {detail.status === 'draft' ? (
                  <Button size="sm" loading={publishing} onClick={publish}>Publish Screening</Button>
                ) : detail.sold_count === 0 ? (
                  <Button variant="secondary" size="sm" loading={publishing} onClick={() => setConfirmUnpublish(true)}>
                    Unpublish
                  </Button>
                ) : (
                  <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                    Locked (tickets already sold)
                  </span>
                )}
              </div>
            </div>

            <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <div className="kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.45rem' }}>
                  <span>Sold vs Capacity</span>
                  <span className="font-mono">{detail.sold_count} / {detail.capacity}</span>
                </div>
                <ProgressBar value={detail.sold_count} max={detail.capacity} tone="amber" height={8} />
              </div>
              <div className="kpi-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.45rem' }}>
                  <span>Checked-in vs Sold</span>
                  <span className="font-mono">{detail.checked_in_count} / {detail.sold_count}</span>
                </div>
                <ProgressBar value={detail.checked_in_count} max={Math.max(1, detail.sold_count)} tone="success" height={8} />
              </div>
            </div>

            <div className="manage-grid">
              <StaffAssignmentPanel
                eventId={detail.id}
                assignedStaff={detail.assigned_staff}
                availableStaff={availableStaff}
                onUpdated={loadAll}
              />

              <section className="panel-card">
                <h2 className="font-display" style={{ margin: '0 0 0.75rem', fontSize: '1.25rem' }}>
                  Recent Check-In Activity
                </h2>
                {logs.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
                    No scans recorded at the gate yet.
                  </p>
                ) : (
                  logs.slice(0, 12).map((log) => (
                    <div key={log.id} className="log-row">
                      <div>
                        <span className="font-mono" style={{ fontSize: '0.82rem' }}>{log.attempted_code}</span>
                        <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)' }}>
                          {log.staff_name} · {formatTime(log.created_at)}
                        </div>
                      </div>
                      <Badge tone={log.result === 'admitted' ? 'success' : 'error'}>
                        {log.result === 'admitted' ? 'Admit' : log.reason.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  ))
                )}
              </section>
            </div>
          </>
        )}
      </main>

      <Modal open={confirmUnpublish} onClose={() => setConfirmUnpublish(false)} title="Unpublish screening?" maxWidth={420}>
        <p style={{ margin: '0 0 1.25rem', color: 'var(--color-text-muted)', fontSize: '0.92rem' }}>
          No tickets have been sold yet, so you can safely move this screening back to <strong>Draft</strong>. It will be hidden from public browsing until you publish it again.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <Button variant="ghost" size="sm" onClick={() => setConfirmUnpublish(false)}>Cancel</Button>
          <Button variant="secondary" size="sm" loading={publishing} onClick={unpublish}>
            Yes, Unpublish
          </Button>
        </div>
      </Modal>
    </div>
  );
}
