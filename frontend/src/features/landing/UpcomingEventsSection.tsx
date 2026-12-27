import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScrollReveal } from '../../components/motion/ScrollReveal';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icon';
import { apiFetch } from '../../lib/api';
import { formatDateTime, formatMoney, getCategoryLabel, getPosterUrl } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { useAuth } from '../auth/AuthContext';
import './UpcomingEventsSection.css';

function pickFeaturedThree(events: EventItem[]): EventItem[] {
  if (events.length <= 3) return events;
  const footballIdx = events.findIndex((e) => e.category.toLowerCase() === 'football');
  if (footballIdx === -1) return events.slice(0, 3);
  const featured = events[footballIdx];
  const others = events.filter((_, i) => i !== footballIdx);
  return [others[0], featured, others[1]];
}

export function UpcomingEventsSection() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const isStaffOrOrg = user?.role === 'staff' || user?.role === 'organizer';

  useEffect(() => {
    apiFetch<{ events: EventItem[] }>('/events')
      .then((res) => setEvents(pickFeaturedThree(res.events)))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section id="experiences" className="upcoming-section">
      <div className="container">
        <ScrollReveal direction="up" className="upcoming-header">
          <span className="upcoming-eyebrow">Our Events</span>
          <h2 className="upcoming-title">Upcoming nights on the big screen</h2>
          <p className="upcoming-subtitle">
            Three signature screenings happening this week across our Addis Ababa halls.
          </p>
        </ScrollReveal>

        {loading ? (
          <div className="upcoming-stage">
            <div className="skeleton" style={{ height: 340, borderRadius: 20 }} />
            <div className="skeleton" style={{ height: 400, borderRadius: 20 }} />
            <div className="skeleton" style={{ height: 340, borderRadius: 20 }} />
          </div>
        ) : events.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>
            New screenings are being scheduled — check back soon.
          </p>
        ) : (
          <div className="upcoming-stage">
            {events.map((ev, idx) => {
              const isFeatured = events.length === 3 ? idx === 1 : idx === 0;
              const direction = idx === 0 ? 'left' : idx === 2 ? 'right' : 'up';
              const tone =
                ev.category === 'football'
                  ? 'success'
                  : ev.category === 'movies'
                    ? 'velvet'
                    : 'amber';

              return (
                <ScrollReveal key={ev.id} direction={direction} delayMs={idx * 100}>
                  <article className={`up-card ${isFeatured ? 'is-featured' : ''}`}>
                    <div className="up-media">
                      <img
                        src={getPosterUrl(ev.poster_url, ev.category)}
                        alt={ev.title}
                        className="up-img"
                      />
                      <div className="up-media-fade" aria-hidden="true" />
                    </div>

                    <div className="up-body">
                      <div className="up-meta-row">
                        <Badge tone={tone}>
                          {ev.category === 'football' && <span className="up-live-dot" />}
                          {getCategoryLabel(ev.category)}
                        </Badge>
                        <span className="up-time">{formatDateTime(ev.starts_at)}</span>
                      </div>

                      <h3 className="up-card-title">{ev.title}</h3>
                      <p className="up-desc">
                        {ev.description || 'Wall-to-wall 4K projection with stadium sound and velvet seating.'}
                      </p>
                      <p className="up-venue">
                        {ev.venue} · {ev.remaining} spots left
                      </p>

                      <div className="up-footer">
                        <div>
                          {isFeatured && <span className="up-price-label">General Admission</span>}
                          <span className="up-price">{formatMoney(ev.price_cents, ev.currency)}</span>
                        </div>
                        {isFeatured ? (
                          <Link to={`/events/${ev.id}`}>
                            <Button size="sm" variant={isStaffOrOrg ? 'outline' : 'primary'}>
                              {isStaffOrOrg ? 'View Details' : 'Book Ticket'}
                            </Button>
                          </Link>
                        ) : (
                          <Link to={`/events/${ev.id}`} className="up-reserve-link">
                            {isStaffOrOrg ? 'View details →' : 'Reserve pass →'}
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}

        <ScrollReveal direction="up" delayMs={140} className="upcoming-more-wrap">
          <Link to="/events" className="upcoming-more-btn">
            <span>See all screenings</span>
            <span className="upcoming-more-circle">
              <Icon name="arrow_forward" size={18} />
            </span>
          </Link>
        </ScrollReveal>

        <ScrollReveal direction="up" delayMs={180} className="upcoming-cta">
          <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.94rem' }}>
            Ready to grab your seat and unlock your 3D QR pass wallet?
          </p>
          <div className="upcoming-cta-actions">
            <Link to="/register">
              <Button size="lg">
                Get Started
                <Icon name="arrow_forward" size={18} />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg">Sign In</Button>
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
