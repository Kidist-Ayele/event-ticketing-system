import { useEffect, useState } from 'react';
import { Footer } from '../../components/layout/Footer';
import { Navbar } from '../../components/layout/Navbar';
import { Icon } from '../../components/ui/Icon';
import { EmptyState } from '../../components/ui/ProgressAndEmpty';
import { apiFetch } from '../../lib/api';
import { CATEGORY_LABELS } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { EventCard } from './EventCard';
import './Events.css';

const CATEGORIES = ['all', 'movies', 'football', 'marathon', 'indie', 'family'];

export function DiscoverPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (query.trim()) params.set('q', query.trim());

      apiFetch<{ events: EventItem[] }>(`/events?${params.toString()}`, { signal: controller.signal })
        .then((res) => setEvents(res.events))
        .catch((err) => {
          if (err.name !== 'AbortError') {
            setError(err instanceof Error ? err.message : 'Failed to load screenings');
          }
        })
        .finally(() => setLoading(false));
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [category, query]);

  return (
    <div>
      <Navbar />
      <main className="container" style={{ paddingTop: '2.5rem', paddingBottom: '2rem' }}>
        <div className="events-header">
          <div>
            <h1 className="font-display" style={{ margin: '0 0 0.35rem', fontSize: 'clamp(1.9rem, 3.6vw, 2.7rem)' }}>
              Discover Screenings
            </h1>
            <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>
              Live availability synced directly from the box office.
            </p>
          </div>
          <div className="search-bar">
            <Icon
              name="search"
              size={18}
              style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-outline)' }}
            />
            <input
              type="search"
              className="search-input"
              placeholder="Search movies, matches, halls..."
              aria-label="Search screenings"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-pills" role="tablist" aria-label="Filter screenings by category">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              className={`filter-pill ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {error && (
          <div className="auth-error" role="alert" style={{ marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="events-grid">
            {[1, 2, 3].map((n) => (
              <div key={n} className="skeleton" style={{ height: 390, borderRadius: 'var(--radius-xl)' }} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon="movie_off"
            title="No screenings found"
            description="Try a different category or clear your search to see everything currently on sale."
          />
        ) : (
          <div className="events-grid">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
