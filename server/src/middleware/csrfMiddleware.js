import { doubleCsrf } from 'csrf-csrf';

if (!process.env.CSRF_SECRET) {
  throw new Error('CSRF_SECRET is missing from server/.env');
}

const isProd = process.env.NODE_ENV === 'production';

// __Host- cookies require HTTPS (secure: true), so dev over http://localhost uses a regular name
const CSRF_COOKIE_NAME = isProd
  ? '__Host-campus-hub.x-csrf-token'
  : 'campus-hub.x-csrf-token';

const csrfCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: isProd,
  path: '/',
};

const {
  invalidCsrfTokenError,
  generateCsrfToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => process.env.CSRF_SECRET,
  // Logged-out visitors have no saved connect.sid yet (saveUninitialized: false), so bind them to
  // 'anonymous'; once logged in, bind the HMAC signature to their persisted Postgres session ID.
  getSessionIdentifier: (req) =>
    req.session?.userId ? req.session.id : 'anonymous',
  cookieName: CSRF_COOKIE_NAME,
  cookieOptions: csrfCookieOptions,
  ignoredMethods: ['GET', 'HEAD', 'OPTIONS'],
  getCsrfTokenFromRequest: (req) => req.headers['x-csrf-token'],
});

/** Clear the signed CSRF cookie when auth state or session identity changes. */
export function clearCsrfCookie(res) {
  res.clearCookie(CSRF_COOKIE_NAME, csrfCookieOptions);
}

/** Express error middleware returning JSON 403 when CSRF validation fails. */
export function csrfErrorHandler(err, req, res, next) {
  if (err === invalidCsrfTokenError || err?.code === 'EBADCSRFTOKEN') {
    // `code` lets the React client tell a stale token apart from a normal permission 403
    return res
      .status(403)
      .json({ error: 'Invalid or missing CSRF token', code: 'EBADCSRFTOKEN' });
  }
  return next(err);
}

export { generateCsrfToken, doubleCsrfProtection };
