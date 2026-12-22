import crypto from 'node:crypto';
import { Visit, VisitorIp } from '../models/index.js';

// One IP counts as a new visit only after 2 hours (refreshing never counts)
const VISIT_WINDOW_HOURS = 2;

// Online = pinged in the last 90 seconds (pings come every 30 seconds)
const ONLINE_WINDOW_MS = 90 * 1000;

// visitorId → time of its last ping. Kept in memory (empty again after a restart)
const lastSeenByVisitor = new Map();

// We store a hash, never the real IP
function hashIp(ip) {
  return crypto.createHash('sha256').update(String(ip)).digest('hex');
}

// Today's date as 'YYYY-MM-DD' in the server's local time (the key of the visits table)
function todayString() {
  return new Date().toLocaleDateString('en-CA');
}

// Count a visit: once per IP every 2 hours
export async function recordVisit(ip) {
  const ipHash = hashIp(ip);
  const windowStart = new Date(Date.now() - VISIT_WINDOW_HOURS * 60 * 60 * 1000);

  // 1. Counted in the last 2 hours? Then stop here
  const visitor = await VisitorIp.findByPk(ipHash);
  if (visitor && visitor.last_counted_at > windowStart) {
    return false;
  }

  // 2. Save the time for this IP
  await VisitorIp.upsert({ ip_hash: ipHash, last_counted_at: new Date() });

  // 3. Add 1 to today's row in `visits`
  const today = todayString();
  const [visit] = await Visit.findOrCreate({
    where: { day: today },
    defaults: { day: today, count: 0 },
  });
  await visit.increment('count'); // UPDATE visits SET count = count + 1
  return true;
}

// Total visits ever, and today's visits
export async function getVisitTotals() {
  const total = await Visit.sum('count');
  const todayRow = await Visit.findByPk(todayString());
  return {
    total_visits: total || 0,
    today_visits: todayRow ? todayRow.count : 0,
  };
}

// This browser is online now
export function markOnline(visitorId) {
  lastSeenByVisitor.set(visitorId, Date.now());
}

// How many browsers pinged in the last 90 seconds (and forget the rest)
export function getOnlineCount() {
  const cutoff = Date.now() - ONLINE_WINDOW_MS;
  for (const [visitorId, lastSeen] of lastSeenByVisitor) {
    if (lastSeen < cutoff) {
      lastSeenByVisitor.delete(visitorId); // silent for 90 s → offline
    }
  }
  return lastSeenByVisitor.size;
}
