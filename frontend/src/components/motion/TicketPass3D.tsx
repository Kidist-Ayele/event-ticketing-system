import { useState, type CSSProperties, type MouseEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { TicketWithEvent } from '../../types/api';
import { formatDateTime, getCategoryLabel } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import './TicketPass3D.css';

interface TicketPass3DProps {
  ticket: TicketWithEvent;
  onShowFullscreen: (ticket: TicketWithEvent) => void;
  onCopyCode: (code: string) => void;
}

/**
 * Signature 3D tilt-and-flip collectible cinema ticket pass.
 * Front shows screening details with holographic sheen; back shows flat high-contrast QR code.
 */
export function TicketPass3D({ ticket, onShowFullscreen, onCopyCode }: TicketPass3DProps) {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const statusTone =
    ticket.status === 'valid' ? 'success' : ticket.status === 'checked_in' ? 'amber' : 'error';
  const statusLabel =
    ticket.status === 'valid'
      ? 'Valid'
      : ticket.status === 'checked_in'
        ? 'Checked In'
        : 'Cancelled';

  const isFootball = ticket.event_category.toLowerCase() === 'football';

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (flipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({ rx: (0.5 - y) * 10, ry: (x - 0.5) * 10, gx: x * 100, gy: y * 100 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const cardStyle: CSSProperties = {
    transform: flipped
      ? 'rotateY(180deg)'
      : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
    ['--gx' as string]: `${tilt.gx}%`,
    ['--gy' as string]: `${tilt.gy}%`,
  };

  return (
    <div className="ticket-scene" onMouseMove={handleMove} onMouseLeave={resetTilt}>
      <div
        className={`ticket-card-3d ${flipped ? 'is-flipped' : ''}`}
        style={cardStyle}
        role="button"
        tabIndex={0}
        aria-label={`${ticket.event_title} ticket pass — press to flip QR code`}
        onClick={() => setFlipped((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped((prev) => !prev);
          }
        }}
      >
        {/* Front face */}
        <div
          className={`ticket-face ${ticket.status === 'valid' ? 'ticket-face-valid' : ''} ${isFootball ? 'ticket-face-football' : ''}`}
        >
          <div className="ticket-sheen" aria-hidden="true" />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
            <Badge tone={statusTone}>{statusLabel}</Badge>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-text-muted)', fontSize: '0.78rem' }}>
              <Icon name="360" size={16} />
              {getCategoryLabel(ticket.event_category)}
            </span>
          </div>

          <div style={{ margin: '1rem 0' }}>
            <h3 className="font-display" style={{ margin: '0 0 0.5rem', fontSize: '1.3rem', lineHeight: 1.2 }}>
              {ticket.event_title}
            </h3>
            <p style={{ margin: '0 0 0.2rem', color: 'var(--color-text-muted)', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Icon name="schedule" size={16} style={{ color: 'var(--color-primary)' }} />
              {formatDateTime(ticket.event_starts_at)}
            </p>
            <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Icon name="meeting_room" size={16} style={{ color: 'var(--color-primary)' }} />
              {ticket.event_venue}
            </p>
          </div>

          <div className="ticket-notch">
            <Button
              size="sm"
              variant="primary"
              onClick={(e) => {
                e.stopPropagation();
                onShowFullscreen(ticket);
              }}
            >
              <Icon name="qr_code_2" size={16} />
              Show to Usher
            </Button>
            <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
              Tap to flip QR
            </span>
          </div>
        </div>

        {/* Back face: flat high-contrast QR for instant scanning */}
        <div className="ticket-face ticket-face-back">
          <div className="ticket-qr-frame">
            <QRCodeSVG value={ticket.code} size={132} level="M" fgColor="#121010" bgColor="#FFFFFF" />
          </div>
          <span className="font-mono" style={{ fontSize: '0.9rem', letterSpacing: '0.06em', color: 'var(--color-text)' }}>
            {ticket.code}
          </span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onCopyCode(ticket.code);
              }}
            >
              <Icon name="content_copy" size={15} />
              Copy Code
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onShowFullscreen(ticket);
              }}
            >
              Full Screen
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
