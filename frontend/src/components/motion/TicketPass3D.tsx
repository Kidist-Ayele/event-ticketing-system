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
 * Collectible cinema ticket pass that flips cleanly to a high-contrast QR code.
 * Uses flat native rendering at rest (zero GPU layer blur) and animates in 3D only while flipping.
 */
export function TicketPass3D({ ticket, onShowFullscreen, onCopyCode }: TicketPass3DProps) {
  const [flipped, setFlipped] = useState(false);
  const [flipCount, setFlipCount] = useState(0);
  const [glow, setGlow] = useState({ gx: 50, gy: 50 });

  const statusTone =
    ticket.status === 'valid' ? 'success' : ticket.status === 'checked_in' ? 'amber' : 'error';
  const statusLabel =
    ticket.status === 'valid'
      ? 'Valid'
      : ticket.status === 'checked_in'
        ? 'Checked In'
        : 'Cancelled';

  const isFootball = ticket.event_category.toLowerCase() === 'football';

  const toggleFlip = () => {
    setFlipped((prev) => !prev);
    setFlipCount((c) => c + 1);
  };

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setGlow({
      gx: ((e.clientX - rect.left) / rect.width) * 100,
      gy: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const style = {
    ['--gx' as string]: `${glow.gx}%`,
    ['--gy' as string]: `${glow.gy}%`,
  } as CSSProperties;

  const faceClasses = [
    'ticket-card-3d',
    flipCount > 0 ? 'is-animating' : '',
    flipped
      ? 'ticket-card-back'
      : [
          ticket.status === 'valid' ? 'ticket-card-valid' : '',
          isFootball ? 'ticket-card-football' : '',
        ].join(' '),
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="ticket-scene" onMouseMove={handleMove}>
      <div
        key={`${flipped}-${flipCount}`}
        className={faceClasses}
        style={style}
        role="button"
        tabIndex={0}
        aria-label={`${ticket.event_title} ticket pass — press to ${flipped ? 'show details' : 'flip to QR code'}`}
        onClick={toggleFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleFlip();
          }
        }}
      >
        {!flipped ? (
          <>
            <div className="ticket-sheen" aria-hidden="true" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <Badge tone={statusTone}>{statusLabel}</Badge>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#ddd4c8', fontSize: '0.82rem', fontWeight: 500 }}>
                <Icon name="360" size={16} />
                {getCategoryLabel(ticket.event_category)}
              </span>
            </div>

            <div style={{ margin: '1rem 0' }}>
              <h3 className="font-display ticket-title">{ticket.event_title}</h3>
              <p className="ticket-meta">
                <Icon name="schedule" size={17} style={{ color: 'var(--color-primary)' }} />
                {formatDateTime(ticket.event_starts_at)}
              </p>
              <p className="ticket-meta" style={{ marginBottom: 0 }}>
                <Icon name="meeting_room" size={17} style={{ color: 'var(--color-primary)' }} />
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
              <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#ddd4c8' }}>
                Tap to flip QR
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="ticket-qr-frame">
              <QRCodeSVG value={ticket.code} size={138} level="M" fgColor="#121010" bgColor="#FFFFFF" />
            </div>
            <span className="font-mono" style={{ fontSize: '0.94rem', fontWeight: 600, letterSpacing: '0.06em', color: '#ffffff' }}>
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
          </>
        )}
      </div>
    </div>
  );
}
