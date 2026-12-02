import pool from '../db/pool.js';

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

/** Increment today's visitor counter in PostgreSQL atomically. */
export async function incrementTodayVisit() {
  await pool.query(
    `INSERT INTO visits (day, count)
     VALUES (CURRENT_DATE, 1)
     ON CONFLICT (day) DO UPDATE SET count = visits.count + 1`
  );
}

/** Return total all-time visits and today's visit count from PostgreSQL. */
export async function getVisitTotals() {
  const result = await pool.query(
    `SELECT COALESCE(SUM(count), 0)::int AS total_visits,
            COALESCE(SUM(CASE WHEN day = CURRENT_DATE THEN count ELSE 0 END), 0)::int AS today_visits
     FROM visits`
  );
  return result.rows[0] || { total_visits: 0, today_visits: 0 };
}

/** Count distinct authenticated users active within the last 5 minutes. */
export async function getOnlineUsersCount(windowMs = ONLINE_WINDOW_MS) {
  const cutoff = Date.now() - windowMs;
  try {
    const result = await pool.query(
      `SELECT COUNT(DISTINCT (sess->>'userId'))::int AS online_users
       FROM session
       WHERE expire > NOW()
         AND sess->>'userId' IS NOT NULL
         AND (sess->>'lastSeen') IS NOT NULL
         AND (sess->>'lastSeen')::bigint >= $1`,
      [cutoff]
    );
    return result.rows[0]?.online_users || 0;
  } catch (err) {
    // Table may not exist on a brand-new DB before the first login creates `session`
    if (err.code === '42P01') {
      return 0;
    }
    throw err;
  }
}
