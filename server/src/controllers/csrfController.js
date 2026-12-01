import { generateCsrfToken } from '../middleware/csrfMiddleware.js';

/** Issue (or reuse) a signed double-submit CSRF cookie and return the header token. */
export function getCsrfToken(req, res) {
  const csrfToken = generateCsrfToken(req, res);
  return res.json({ csrfToken });
}
