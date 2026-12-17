import crypto from 'node:crypto';
import { Visit, VisitorIp } from '../models/index.js';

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

// Today's date as 'YYYY-MM-DD' in the server's local time (the key of the visits table)
function todayString() {
  return new Date().toLocaleDateString('en-CA');
}

/**
 * Count a visit for this IP unless it was already counted in the last VISIT_WINDOW_HOURS.
 * Returns true when the counter went up.
 */
export async function recordVisit(ip) {
  const ipHash = hashIp(ip);
  const windowStart = new Date(Date.now() - VISIT_WINDOW_HOURS * 60 * 60 * 1000);

  // 1. Counted recently? Then this is a refresh or a new tab: do not count it again.
  const visitor = await VisitorIp.findByPk(ipHash);
  if (visitor && visitor.last_counted_at > windowStart) {
    return false;
  }

  // 2. Remember when this IP was counted (creates the row the first time).
  await VisitorIp.upsert({ ip_hash: ipHash, last_counted_at: new Date() });

  // 3. Add one to today's row in `visits` (creates the row on the first visit of the day).
  const today = todayString();
  const [visit] = await Visit.findOrCreate({
    where: { day: today },
    defaults: { day: today, count: 0 },
  });
  await visit.increment('count'); // UPDATE visits SET count = count + 1
  return true;
}

/** Return total all-time visits and today's visit count. */
export async function getVisitTotals() {
  const total = await Visit.sum('count');
  const todayRow = await Visit.findByPk(todayString());
  return {
    total_visits: total || 0,
    today_visits: todayRow ? todayRow.count : 0,
  };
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
