import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { useToast } from '../../components/ui/Toast';
import { apiFetch } from '../../lib/api';
import type { User } from '../../types/api';

interface StaffAssignmentPanelProps {
  eventId: string;
  assignedStaff: User[];
  availableStaff: User[];
  onUpdated: () => void;
}

export function StaffAssignmentPanel({
  eventId,
  assignedStaff,
  availableStaff,
  onUpdated,
}: StaffAssignmentPanelProps) {
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);

  const assignedIds = new Set(assignedStaff.map((s) => s.id));
  const unassigned = availableStaff.filter((s) => !assignedIds.has(s.id));

  const assign = async () => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await apiFetch(`/organizer/events/${eventId}/staff`, {
        method: 'POST',
        body: JSON.stringify({ staff_id: selectedId }),
      });
      setSelectedId('');
      showToast('Usher assigned to screening', 'success');
      onUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to assign usher', 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (staffId: string) => {
    setBusy(true);
    try {
      await apiFetch(`/organizer/events/${eventId}/staff/${staffId}`, { method: 'DELETE' });
      showToast('Usher removed', 'info');
      onUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove usher', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel-card">
      <h2 className="font-display" style={{ margin: '0 0 0.35rem', fontSize: '1.25rem' }}>
        Assigned Ushers
      </h2>
      <p style={{ margin: '0 0 1rem', fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
        Only assigned door staff can check in tickets for this screening.
      </p>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <select
          className="field-input"
          aria-label="Select usher to assign"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
        >
          <option value="">Choose an usher...</option>
          {unassigned.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.email})
            </option>
          ))}
        </select>
        <Button size="sm" disabled={!selectedId || busy} onClick={assign}>
          Add
        </Button>
      </div>

      {assignedStaff.length === 0 ? (
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
          No ushers assigned yet.
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          {assignedStaff.map((s) => (
            <div key={s.id} className="staff-chip">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{s.name}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{s.email}</div>
              </div>
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => remove(s.id)} aria-label={`Remove ${s.name}`}>
                <Icon name="person_remove" size={18} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
