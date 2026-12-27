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

const PRESET_POSTERS = [
  { label: 'Sci-Fi', url: '/images/poster-scifi.jpg' },
  { label: 'Football', url: '/images/poster-football.jpg' },
  { label: 'Marathon', url: '/images/poster-marathon.jpg' },
  { label: 'Auditorium', url: '/images/auth-auditorium.jpg' },
  { label: 'Velvet Seat', url: '/images/hero-armchair.jpg' },
];

type FormErrors = Partial<Record<'title' | 'venue' | 'priceEtb' | 'capacity' | 'startsAt', string>>;

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

function defaultStartDateTime(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(19, 0, 0, 0);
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
  const [startsAt, setStartsAt] = useState(defaultStartDateTime);
  const [priceEtb, setPriceEtb] = useState('300');
  const [capacity, setCapacity] = useState('80');
  const [soldCount, setSoldCount] = useState(0);
  const [posterUrl, setPosterUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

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
        setSoldCount(ev.sold_count);
        setPosterUrl(ev.poster_url);
        setDescription(ev.description);
      })
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load screening', 'error'));
  }, [id, showToast]);

  const validate = (): FormErrors => {
    const errs: FormErrors = {};
    if (!title.trim()) errs.title = 'Please enter a screening title.';
    if (!venue.trim()) errs.venue = 'Please specify a hall or venue.';
    if (!startsAt || Number.isNaN(new Date(startsAt).getTime())) {
      errs.startsAt = 'Please choose a valid date and time.';
    }
    const priceNum = Number(priceEtb);
    if (priceEtb.trim() === '' || Number.isNaN(priceNum) || priceNum < 0) {
      errs.priceEtb = 'Ticket price must be 0 or higher.';
    }
    const capNum = Number(capacity);
    if (!Number.isInteger(capNum) || capNum < 1) {
      errs.capacity = 'Capacity must be at least 1 seat.';
    } else if (isEdit && capNum < soldCount) {
      errs.capacity = `Capacity cannot be lower than ${soldCount} already sold ticket(s).`;
    }
    return errs;
  };

  const priceCents = Math.max(0, Math.round((Number(priceEtb) || 0) * 100));

  const save = async (e: FormEvent, publishAfter = false) => {
    e.preventDefault();
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Please fix the highlighted fields before saving.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        venue: venue.trim(),
        poster_url: posterUrl.trim(),
        description: description.trim(),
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
      showToast(err instanceof Error ? err.message : 'Failed to save screening', 'error');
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
          <form className="panel-card" noValidate onSubmit={(e) => save(e, false)} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <InputField id="ev-title" label="Screening title" value={title} error={fieldErrors.title} onChange={(e) => { setTitle(e.target.value); setFieldErrors((f) => ({ ...f, title: undefined })); }} placeholder="UCL Night: Real Madrid vs Barcelona" />
            <div className="form-grid-2">
              <SelectField id="ev-cat" label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="movies">Movies</option>
                <option value="football">Football Live</option>
                <option value="marathon">Marathons</option>
                <option value="indie">Indie &amp; Q&amp;A</option>
                <option value="family">Family</option>
              </SelectField>
              <InputField id="ev-venue" label="Venue / Hall" value={venue} error={fieldErrors.venue} onChange={(e) => { setVenue(e.target.value); setFieldErrors((f) => ({ ...f, venue: undefined })); }} />
            </div>
            <div className="form-grid-2">
              <InputField id="ev-price" label="Ticket price (ETB)" type="number" min={0} step="1" value={priceEtb} error={fieldErrors.priceEtb} onChange={(e) => { setPriceEtb(e.target.value); setFieldErrors((f) => ({ ...f, priceEtb: undefined })); }} />
              <InputField id="ev-cap" label="Hall capacity" type="number" min={1} value={capacity} error={fieldErrors.capacity} onChange={(e) => { setCapacity(e.target.value); setFieldErrors((f) => ({ ...f, capacity: undefined })); }} />
            </div>
            <InputField id="ev-start" label="Date & time" type="datetime-local" value={startsAt} error={fieldErrors.startsAt} onChange={(e) => { setStartsAt(e.target.value); setFieldErrors((f) => ({ ...f, startsAt: undefined })); }} />

            <div>
              <InputField id="ev-poster" label="Poster image URL (or pick a preset below)" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} placeholder="Leave blank for category artwork" />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.6rem' }}>
                {PRESET_POSTERS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setPosterUrl(p.url)}
                    style={{
                      padding: 0,
                      borderRadius: 8,
                      overflow: 'hidden',
                      border: posterUrl === p.url ? '2px solid var(--color-primary)' : '1px solid var(--color-outline-variant)',
                      background: 'none',
                      cursor: 'pointer',
                      width: 66,
                      height: 40,
                    }}
                    title={`Use ${p.label} poster`}
                  >
                    <img src={p.url} alt={p.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            </div>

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
                  {venue || 'Hall TBA'} · {capacity || 0} seats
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
