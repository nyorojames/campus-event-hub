import crypto from 'node:crypto';
import { QueryTypes } from 'sequelize';
import { sequelize } from '../models/index.js';

// The same IP is counted again only after this many hours (refreshing never counts)
const VISIT_WINDOW_HOURS = 2;

// A browser counts as online if it pinged in the last 90 seconds.
// The footer pings every 30 seconds; background tabs may slow to once a minute.
const ONLINE_WINDOW_MS = 90 * 1000;

// visitorId -> time of its last ping. Kept in server memory: it is short-lived data,
// and it starts empty again when the server restarts.
const lastSeenByVisitor = new Map();

function hashIp(ip) {
  return crypto.createHash('sha256').update(String(ip)).digest('hex');
}

/**
 * Count a visit for this IP unless it was already counted in the last VISIT_WINDOW_HOURS.
 * Returns true when the counter went up.
 */
export async function recordVisit(ip) {
  return sequelize.transaction(async (transaction) => {
    // Insert the IP the first time we see it. If it exists, update it only when its
    // last count is older than the window. RETURNING gives a row only if one of those happened.
    const counted = await sequelize.query(
      `INSERT INTO visitor_ips (ip_hash, last_counted_at)
       VALUES ($1, NOW())
       ON CONFLICT (ip_hash) DO UPDATE SET last_counted_at = NOW()
       WHERE visitor_ips.last_counted_at < NOW() - make_interval(hours => $2::int)
       RETURNING ip_hash`,
      { bind: [hashIp(ip), VISIT_WINDOW_HOURS], type: QueryTypes.SELECT, transaction }
    );

    if (counted.length === 0) {
      return false; // same IP inside the window: refresh, new tab, etc.
    }

    await sequelize.query(
      `INSERT INTO visits (day, count)
       VALUES (CURRENT_DATE, 1)
       ON CONFLICT (day) DO UPDATE SET count = visits.count + 1`,
      { transaction }
    );
    return true;
  });
}

/** Return total all-time visits and today's visit count from PostgreSQL. */
export async function getVisitTotals() {
  const rows = await sequelize.query(
    `SELECT COALESCE(SUM(count), 0)::int AS total_visits,
            COALESCE(SUM(CASE WHEN day = CURRENT_DATE THEN count ELSE 0 END), 0)::int AS today_visits
     FROM visits`,
    { type: QueryTypes.SELECT }
  );
  return rows[0] || { total_visits: 0, today_visits: 0 };
}

/** Remember that this browser is on the site right now. */
export function markOnline(visitorId) {
  lastSeenByVisitor.set(visitorId, Date.now());
}

/** Count browsers seen in the last ONLINE_WINDOW_MS, forgetting the ones that left. */
export function getOnlineCount() {
  const cutoff = Date.now() - ONLINE_WINDOW_MS;
  for (const [visitorId, lastSeen] of lastSeenByVisitor) {
    if (lastSeen < cutoff) {
      lastSeenByVisitor.delete(visitorId);
    }
  }
  return lastSeenByVisitor.size;
}
