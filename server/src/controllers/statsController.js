import crypto from 'node:crypto';
import {
  getOnlineCount,
  getVisitTotals,
  markOnline,
  recordVisit,
} from '../services/statsService.js';

// Random ID that tells one browser apart from another for the online count.
// (Not the IP: everyone on the campus Wi-Fi shares one IP and would count as one person.)
const VISITOR_ID_COOKIE = 'campus_hub_vid';
const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;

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

/**
 * GET /api/visits/ping — the footer calls this when the site opens and every 30 seconds.
 * 1. Counts a visit if this IP was not counted in the last 2 hours.
 * 2. Marks this browser as online.
 * 3. Returns the numbers the footer shows.
 */
export async function pingVisit(req, res) {
  try {
    // req.ip is the visitor's address (index.js trusts the Vite proxy's X-Forwarded-For header)
    await recordVisit(req.ip);
    markOnline(getVisitorId(req, res));

    const totals = await getVisitTotals();
    res.set('Cache-Control', 'no-store');
    return res.json({
      totalVisits: totals.total_visits,
      onlineUsers: getOnlineCount(),
    });
  } catch (err) {
    console.error('Visit ping failed:', err.message);
    return res.status(500).json({ error: 'Failed to load site stats' });
  }
}

/** Admin-only analytics endpoint returning total visits, today's visits, and online users. */
export async function getAdminStats(req, res) {
  try {
    const totals = await getVisitTotals();

    res.set('Cache-Control', 'no-store');
    return res.json({
      totalVisits: totals.total_visits,
      todayVisits: totals.today_visits,
      onlineUsers: getOnlineCount(),
    });
  } catch (err) {
    console.error('Load admin stats failed:', err.message);
    return res.status(500).json({ error: 'Failed to load site stats' });
  }
}
