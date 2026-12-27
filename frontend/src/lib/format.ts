const CATEGORY_POSTERS: Record<string, string> = {
  football: '/images/poster-football.jpg',
  movies: '/images/poster-scifi.jpg',
  indie: '/images/auth-auditorium.jpg',
  marathon: '/images/poster-marathon.jpg',
  family: '/images/hero-armchair.jpg',
};

export const CATEGORY_LABELS: Record<string, string> = {
  all: 'All',
  movies: 'Movies',
  football: 'Football Live',
  marathon: 'Marathons',
  indie: 'Indie & Q&A',
  family: 'Family',
};

export function getPosterUrl(posterUrl: string | undefined, category: string): string {
  if (posterUrl && posterUrl.trim() !== '') {
    return posterUrl;
  }
  return CATEGORY_POSTERS[category.toLowerCase()] ?? '/images/poster-scifi.jpg';
}

export function formatMoney(cents: number, currency = 'ETB'): string {
  const amount = cents / 100;
  return `${amount.toLocaleString('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} ${currency}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category.toLowerCase()] ?? category;
}

/**
 * Generates a UUID-like idempotency key that works on both HTTPS/localhost
 * and plain HTTP LAN IP addresses (where crypto.randomUUID is unavailable).
 */
export function createIdempotencyKey(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  if (c && typeof c.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
