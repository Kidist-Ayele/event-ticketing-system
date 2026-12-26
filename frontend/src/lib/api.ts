const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';
const TOKEN_KEY = 'reelora_token';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function friendlyMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Please check the information you entered and try again.';
    case 401:
      return 'Please sign in again to continue.';
    case 402:
      return 'Payment was declined. No tickets were reserved.';
    case 403:
      return "You don't have permission to perform this action.";
    case 404:
      return "We couldn't find what you requested. Please refresh or restart the server if it was just updated.";
    case 409:
      return 'This action cannot be completed right now because the item has already changed.';
    default:
      return status >= 500
        ? 'Something went wrong on our side. Please try again in a moment.'
        : 'Unable to complete your request. Please try again.';
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch (err) {
    // Re-throw AbortError untouched so cancelled StrictMode/filter requests never flash error banners.
    if (err instanceof Error && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError('Cannot reach the server right now. Please make sure the backend is running.', 0);
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const serverMessage =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : null;
    throw new ApiError(serverMessage ?? friendlyMessageForStatus(response.status), response.status, data);
  }

  return data as T;
}
