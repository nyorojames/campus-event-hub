import { generateCsrfToken } from '../middleware/csrfMiddleware.js';

// GET /api/csrf-token — sets the CSRF cookie and returns the token for the header
export function getCsrfToken(req, res) {
  const csrfToken = generateCsrfToken(req, res);
  return res.json({ csrfToken });
}
