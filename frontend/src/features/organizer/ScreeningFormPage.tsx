import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SubPageHeader } from '../../components/layout/SubPageHeader';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { InputField, SelectField, TextareaField } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { apiFetch } from '../../lib/api';
import { formatMoney, getCategoryLabel, getPosterUrl } from '../../lib/format';
import type { EventItem, OrganizerEventDetail } from '../../types/api';
import './Organizer.css';

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function ScreeningFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('movies');
  const [venue, setVenue] = useState('Hall 1 — Giant Screen');
  const [startsAt, setStartsAt] = useState('2026-12-30T19:00');
  const [priceEtb, setPriceEtb] = useState('300');
  const [capacity, setCapacity] = useState('80');
  const [posterUrl, setPosterUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    apiFetch<OrganizerEventDetail>(`/organizer/events/${id}`)
      .then((ev) => {
        setTitle(ev.title);
        setCategory(ev.category);
        setVenue(ev.venue);
        setStartsAt(toLocalInput(ev.starts_at));
        setPriceEtb(String(ev.price_cents / 100));
        setCapacity(String(ev.capacity));
        setPosterUrl(ev.poster_url);
        setDescription(ev.description);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load screening'));
  }, [id]);

  const priceCents = Math.max(0, Math.round((Number(priceEtb) || 0) * 100));

  const save = async (e: FormEvent, publishAfter = false) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        title,
        category,
        venue,
        poster_url: posterUrl,
        description,
        starts_at: new Date(startsAt).toISOString(),
        price_cents: priceCents,
        capacity: Number(capacity),
      };

      const saved = isEdit
        ? await apiFetch<EventItem>(`/organizer/events/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch<EventItem>('/organizer/events', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      if (publishAfter && saved.status !== 'published') {
        await apiFetch(`/organizer/events/${saved.id}/publish`, { method: 'POST' });
      }
      showToast(isEdit ? 'Screening updated!' : 'Screening created!', 'success');
      navigate(`/organizer/events/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save screening');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SubPageHeader backTo={isEdit ? `/organizer/events/${id}` : '/organizer'} backLabel="Back to Studio" />
      <main className="container" style={{ paddingTop: '2.25rem', paddingBottom: '4rem' }}>
        <h1 className="font-display" style={{ margin: '0 0 1.5rem', fontSize: 'clamp(1.8rem, 3.2vw, 2.4rem)' }}>
          {isEdit ? 'Edit Screening' : 'Create Screening'}
        </h1>

        <div className="builder-grid">
          <form className="panel-card" onSubmit={(e) => save(e, false)} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {error && <div className="auth-error" role="alert">{error}</div>}
            <InputField id="ev-title" label="Screening title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="UCL Night: Real Madrid vs Barcelona" required />
            <div className="form-grid-2">
              <SelectField id="ev-cat" label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="movies">Movies</option>
                <option value="football">Football Live</option>
                <option value="marathon">Marathons</option>
                <option value="indie">Indie &amp; Q&amp;A</option>
                <option value="family">Family</option>
              </SelectField>
              <InputField id="ev-venue" label="Venue / Hall" value={venue} onChange={(e) => setVenue(e.target.value)} required />
            </div>
            <div className="form-grid-2">
              <InputField id="ev-price" label="Ticket price (ETB)" type="number" min={0} step="1" value={priceEtb} onChange={(e) => setPriceEtb(e.target.value)} required />
              <InputField id="ev-cap" label="Hall capacity" type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
            </div>
            <InputField id="ev-start" label="Date & time" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
            <InputField id="ev-poster" label="Poster URL (optional)" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="Leave blank to use REELORA cinema art" />
            <TextareaField id="ev-desc" label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Share what makes this screening special..." />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.5rem' }}>
              <Button type="submit" variant="outline" loading={saving}>
                {isEdit ? 'Save Changes' : 'Save as Draft'}
              </Button>
              {!isEdit && (
                <Button type="button" loading={saving} onClick={(e) => save(e, true)}>
                  Create &amp; Publish
                </Button>
              )}
            </div>
          </form>

          <aside className="panel-card">
            <span className="kpi-label">Live Card Preview</span>
            <div style={{ marginTop: '0.9rem', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--color-outline-variant)', background: 'var(--color-surface-container)' }}>
              <img src={getPosterUrl(posterUrl, category)} alt="Preview" style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover' }} />
              <div style={{ padding: '1rem' }}>
                <Badge tone={category === 'football' ? 'success' : 'amber'}>{getCategoryLabel(category)}</Badge>
                <h3 className="font-display" style={{ margin: '0.6rem 0 0.25rem', fontSize: '1.15rem' }}>
                  {title || 'Untitled Screening'}
                </h3>
                <p style={{ margin: '0 0 0.7rem', fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
                  {venue} · {capacity || 0} seats
                </p>
                <span className="font-mono" style={{ fontWeight: 600 }}>{formatMoney(priceCents, 'ETB')}</span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
