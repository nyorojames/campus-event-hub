// The CSRF token, kept in memory after the first request
let cachedCsrfToken = null;

// Requests that change data need the CSRF token
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Forget the token (after login, register or logout)
export function clearCsrfToken() {
  cachedCsrfToken = null;
}

// Ask the server for a token the first time, then reuse it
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

// Use this instead of fetch() for every API call.
// It sends the login cookie, and the CSRF token on POST/PUT/PATCH/DELETE.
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

  // Token too old (e.g. logged in/out in another tab)? Get a new one and try once more
  if (res.status === 403 && MUTATING_METHODS.has(method)) {
    const data = await res.clone().json().catch(() => null);
    if (data?.code === 'EBADCSRFTOKEN') {
      clearCsrfToken();
      return send();
    }
  }

  return res;
}

// apiFetch + read the JSON + stop with the server's error message if it failed.
// Example: const data = await apiJson('/api/events');
// (Pages that must react to one status, like 404 → "not found", use apiFetch.)
export async function apiJson(url, options) {
  const res = await apiFetch(url, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}
