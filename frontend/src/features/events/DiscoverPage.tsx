import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { Navbar } from '../../components/layout/Navbar';
import { CategoryBurst } from '../../components/motion/CategoryBurst';
import { Icon } from '../../components/ui/Icon';
import { EmptyState } from '../../components/ui/ProgressAndEmpty';
import { apiFetch } from '../../lib/api';
import { CATEGORY_LABELS } from '../../lib/format';
import type { EventItem } from '../../types/api';
import { EventCard } from './EventCard';
import './Events.css';

const CATEGORIES = ['all', 'movies', 'football', 'marathon', 'indie', 'family'];

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') ?? 'all';
  const [category, setCategory] = useState(CATEGORIES.includes(initialCat) ? initialCat : 'all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [slowRefresh, setSlowRefresh] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [error, setError] = useState('');

  // Debounce only text search; category pill switches fire immediately with zero blink.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  const handleCategoryChange = (nextCat: string) => {
    setCategory(nextCat);
    if (nextCat === 'movies' || nextCat === 'football') {
      setBurstTrigger((n) => n + 1);
    }
    const next = new URLSearchParams(searchParams);
    if (nextCat === 'all') {
      next.delete('category');
    } else {
      next.set('category', nextCat);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const controller = new AbortController();
    // Only show a loading dim/spinner if the request takes longer than 180ms (prevents fast-query blink).
    const slowTimer = window.setTimeout(() => setSlowRefresh(true), 180);
    setError('');

    const params = new URLSearchParams();
    if (category !== 'all') params.set('category', category);
    if (debouncedQuery) params.set('q', debouncedQuery);

    apiFetch<{ events: EventItem[] }>(`/events?${params.toString()}`, { signal: controller.signal })
      .then((res) => {
        setEvents(res.events);
        setError('');
      })
      .catch((err) => {
        if (!controller.signal.aborted && err?.name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Failed to load screenings');
        }
      })
      .finally(() => {
        window.clearTimeout(slowTimer);
        if (!controller.signal.aborted) {
          setInitialLoading(false);
          setSlowRefresh(false);
        }
      });

    return () => {
      window.clearTimeout(slowTimer);
      controller.abort();
    };
  }, [category, debouncedQuery]);

  return (
    <div className="page-shell">
      <Navbar />
      <CategoryBurst category={category} trigger={burstTrigger} />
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

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '2rem' }}>
          <div className="filter-pills" role="tablist" aria-label="Filter screenings by category" style={{ marginBottom: 0 }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={category === cat}
                className={`filter-pill ${category === cat ? 'active' : ''}`}
                onClick={() => handleCategoryChange(cat)}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
          {slowRefresh && !initialLoading && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--color-primary)' }}>
              <span className="btn-spinner" aria-hidden="true" />
              Updating…
            </span>
          )}
        </div>

        {error && (
          <div className="auth-error" role="alert" style={{ marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        {initialLoading ? (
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
          <div
            className="events-grid"
            style={{
              opacity: slowRefresh ? 0.65 : 1,
              transition: 'opacity 160ms ease',
            }}
          >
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
