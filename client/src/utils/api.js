// In-memory CSRF token cache (cleared on auth changes; never stored in localStorage)
let cachedCsrfToken = null;

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Reset the cached CSRF token when login, register, or logout changes session identity. */
export function clearCsrfToken() {
  cachedCsrfToken = null;
}

async function getCsrfToken() {
  if (cachedCsrfToken) {
    return cachedCsrfToken;
  }

  const res = await fetch('/api/csrf-token', { credentials: 'include' });
  if (!res.ok) {
    throw new Error('Failed to load CSRF token');
  }

  const data = await res.json();
  cachedCsrfToken = data.csrfToken;
  return cachedCsrfToken;
}

/** Wrapper around fetch() that sends session cookies and attaches X-CSRF-Token on writes. */
export async function apiFetch(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();

  async function send() {
    const headers = new Headers(options.headers || {});
    if (MUTATING_METHODS.has(method)) {
      headers.set('X-CSRF-Token', await getCsrfToken());
    }
    return fetch(url, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });
  }

  const res = await send();

  // The cached token goes stale if the server session expired or changed (e.g. the user
  // logged in or out in another tab). Fetch a fresh token and retry the request once.
  if (res.status === 403 && MUTATING_METHODS.has(method)) {
    const data = await res.clone().json().catch(() => null);
    if (data?.code === 'EBADCSRFTOKEN') {
      clearCsrfToken();
      return send();
    }
  }

  return res;
}
