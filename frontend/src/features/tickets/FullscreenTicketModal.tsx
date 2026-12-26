import { QRCodeSVG } from 'qrcode.react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { Modal } from '../../components/ui/Modal';
import { formatDateTime } from '../../lib/format';
import type { TicketWithEvent } from '../../types/api';

interface FullscreenTicketModalProps {
  ticket: TicketWithEvent | null;
  onClose: () => void;
  onCopyCode: (code: string) => void;
}

export function FullscreenTicketModal({ ticket, onClose, onCopyCode }: FullscreenTicketModalProps) {
  if (!ticket) return null;

  const tone =
    ticket.status === 'valid' ? 'success' : ticket.status === 'checked_in' ? 'amber' : 'error';
  const label =
    ticket.status === 'valid'
      ? 'Valid for Entry'
      : ticket.status === 'checked_in'
        ? 'Already Checked In'
        : 'Cancelled';

  return (
    <Modal open={Boolean(ticket)} onClose={onClose} title="Show to Usher" maxWidth={400}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1rem' }}>
        <Badge tone={tone}>{label}</Badge>
        <div>
          <h3 className="font-display" style={{ margin: '0 0 0.25rem', fontSize: '1.35rem' }}>
            {ticket.event_title}
          </h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)' }}>
            {ticket.event_venue} · {formatDateTime(ticket.event_starts_at)}
          </p>
        </div>

        <div
          style={{
            background: '#FFFFFF',
            padding: '1.25rem',
            borderRadius: 'var(--radius-lg)',
            lineHeight: 0,
            boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
          }}
        >
          <QRCodeSVG value={ticket.code} size={220} level="H" fgColor="#000000" bgColor="#FFFFFF" />
        </div>

        <div className="font-mono" style={{ fontSize: '1.05rem', letterSpacing: '0.06em', color: 'var(--color-primary)' }}>
          {ticket.code}
        </div>

        <Button variant="outline" fullWidth onClick={() => onCopyCode(ticket.code)}>
          <Icon name="content_copy" size={16} />
          Copy Ticket Code
        </Button>
      </div>
    </Modal>
  );
}
