import { doubleCsrf } from 'csrf-csrf';

// CSRF = another website tricking the browser into sending a request to our API.
// Every POST/PUT/PATCH/DELETE must send a token that only our own pages can read.

if (!process.env.CSRF_SECRET) {
  throw new Error('CSRF_SECRET is missing from server/.env');
}

// The signed copy of the token lives in this cookie; the browser also sends it in a header
const CSRF_COOKIE_NAME = 'campus-hub.x-csrf-token';

const csrfCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production', // HTTPS-only once deployed
  path: '/',
};

const {
  invalidCsrfTokenError,
  generateCsrfToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  // Tie the token to the login session; logged-out visitors all count as 'anonymous'
  getSessionIdentifier: (req) =>
    req.session?.userId ? req.session.id : 'anonymous',
  cookieName: CSRF_COOKIE_NAME,
  cookieOptions: csrfCookieOptions,
  // GET requests only read data, so they need no token
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  // apiFetch (client/src/utils/api.js) puts the token in this header
  getCsrfTokenFromRequest: (req) => req.headers['x-csrf-token'],
});

// Delete the CSRF cookie after login/logout, so the next request gets a fresh token
export function clearCsrfCookie(res) {
  res.clearCookie(CSRF_COOKIE_NAME, csrfCookieOptions);
}

// Wrong or missing token → 403 with a JSON error (instead of an HTML error page)
export function csrfErrorHandler(err, req, res, next) {
  if (err === invalidCsrfTokenError || err?.code === 'EBADCSRFTOKEN') {
    // apiFetch looks for this code to fetch a new token and try once more
    return res
      .status(403)
      .json({ error: 'Invalid or missing CSRF token', code: 'EBADCSRFTOKEN' });
  }
  return next(err);
}

export { generateCsrfToken, doubleCsrfProtection };
