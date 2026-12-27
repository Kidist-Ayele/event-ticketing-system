import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { ProgressBar } from '../../components/ui/ProgressAndEmpty';
import { formatDateTime, formatMoney, getCategoryLabel, getPosterUrl } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { useAuth } from '../auth/AuthContext';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const { user } = useAuth();
  const soldOut = event.remaining === 0;
  const eventPassed = new Date(event.starts_at).getTime() <= Date.now();
  const lowStock = !soldOut && !eventPassed && event.remaining <= 10;
  const canBook = !soldOut && !eventPassed && (!user || user.role === 'attendee');

  return (
    <article className="event-card">
      <div className="event-card-media">
        <img
          src={getPosterUrl(event.poster_url, event.category)}
          alt={event.title}
          className="event-card-img"
        />
        <div className="event-card-badges">
          <Badge tone={event.category === 'football' ? 'success' : 'amber'}>
            {getCategoryLabel(event.category)}
          </Badge>
          {eventPassed && <Badge tone="neutral">Ended</Badge>}
          {!eventPassed && soldOut && <Badge tone="error">Sold Out</Badge>}
          {lowStock && <Badge tone="velvet">{event.remaining} left</Badge>}
        </div>
      </div>

      <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
        <div>
          <h3 className="font-display" style={{ margin: '0 0 0.45rem', fontSize: '1.22rem', lineHeight: 1.25 }}>
            {event.title}
          </h3>
          <p style={{ margin: '0 0 0.25rem', fontSize: '0.86rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Icon name="schedule" size={16} style={{ color: 'var(--color-primary)' }} />
            {formatDateTime(event.starts_at)}
          </p>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <Icon name="meeting_room" size={16} style={{ color: 'var(--color-primary)' }} />
            {event.venue}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
            <span>Tickets left</span>
            <span className="font-mono">{event.remaining} / {event.capacity}</span>
          </div>
          <ProgressBar
            value={event.sold_count}
            max={event.capacity}
            tone={soldOut ? 'error' : lowStock ? 'amber' : 'success'}
          />
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
          <span className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--color-text)' }}>
            {formatMoney(event.price_cents, event.currency)}
          </span>
          <Link to={`/events/${event.id}`}>
            <Button size="sm" variant={canBook ? 'primary' : 'outline'}>
              {canBook ? 'Book Pass' : 'Details'}
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
