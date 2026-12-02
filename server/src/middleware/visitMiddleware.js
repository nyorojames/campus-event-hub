export const VISITOR_COOKIE_NAME = 'campus_hub_visited';

const TOUCH_INTERVAL_MS = 60 * 1000;

/** Format a local calendar date as YYYY-MM-DD to match PostgreSQL CURRENT_DATE. */
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Record throttled session activity (req.session.lastSeen) for logged-in users
 * so online-user counts reflect activity in the last 5 minutes without writing
 * to PostgreSQL on every single request.
 */
export function touchSessionActivity(req, res, next) {
  if (req.session?.userId) {
    const now = Date.now();
    if (!req.session.lastSeen || now - req.session.lastSeen >= TOUCH_INTERVAL_MS) {
      req.session.lastSeen = now;
    }
  }
  return next();
}
