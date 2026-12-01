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
  const headers = new Headers(options.headers || {});

  if (MUTATING_METHODS.has(method)) {
    const token = await getCsrfToken();
    headers.set('X-CSRF-Token', token);
  }

  return fetch(url, {
    ...options,
    method,
    headers,
    credentials: 'include',
  });
}
