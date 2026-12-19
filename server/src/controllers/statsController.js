import crypto from 'node:crypto';
import {
  getOnlineCount,
  getVisitTotals,
  markOnline,
  recordVisit,
} from '../services/statsService.js';

// A random ID per browser, for the "online now" count.
// Not the IP: everyone on campus Wi-Fi shares one IP.
const VISITOR_ID_COOKIE = 'campus_hub_vid';
const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;

// Read this browser's ID from its cookie, or make a new one
function getVisitorId(req, res) {
  const existing = req.cookies?.[VISITOR_ID_COOKIE];
  if (typeof existing === 'string' && /^[0-9a-f-]{36}$/.test(existing)) {
    return existing;
  }

  const visitorId = crypto.randomUUID();
  res.cookie(VISITOR_ID_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: ONE_YEAR_MS,
    path: '/',
  });
  return visitorId;
}

// GET /api/visits/ping — called when the site opens and every 30 seconds.
// Counts the visit, marks this browser online, returns the numbers.
export async function pingVisit(req, res) {
  try {
    // 1. Count the visit (once per IP every 2 hours)
    await recordVisit(req.ip);
    // 2. Remember this browser is online now
    markOnline(getVisitorId(req, res));

    // 3. Read the numbers and send them back
    const totals = await getVisitTotals();
    res.set('Cache-Control', 'no-store');
    return res.json({
      totalVisits: totals.total_visits,
      todayVisits: totals.today_visits, // shown on the Admin Console
      onlineUsers: getOnlineCount(),
    });
  } catch (err) {
    console.error('Visit ping failed:', err.message);
    return res.status(500).json({ error: 'Failed to load site stats' });
  }
}
