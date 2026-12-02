import {
  getOnlineUsersCount,
  getVisitTotals,
  incrementTodayVisit,
} from '../services/statsService.js';
import {
  VISITOR_COOKIE_NAME,
  getLocalDateKey,
} from '../middleware/visitMiddleware.js';

/** Silently track one daily unique visit via HttpOnly cookie and return 204 No Content. */
export async function recordVisit(req, res) {
  try {
    const today = getLocalDateKey();
    if (req.cookies?.[VISITOR_COOKIE_NAME] !== today) {
      res.cookie(VISITOR_COOKIE_NAME, today, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24,
        path: '/',
      });
      await incrementTodayVisit();
    }

    return res.status(204).end();
  } catch (err) {
    console.error('Record visit failed:', err.message);
    return res.status(204).end();
  }
}

/** Admin-only analytics endpoint returning total visits, today's visits, and 5m online users. */
export async function getAdminStats(req, res) {
  try {
    const [totals, onlineUsers] = await Promise.all([
      getVisitTotals(),
      getOnlineUsersCount(),
    ]);

    res.set('Cache-Control', 'no-store');
    return res.json({
      totalVisits: totals.total_visits,
      todayVisits: totals.today_visits,
      onlineUsers,
    });
  } catch (err) {
    console.error('Load admin stats failed:', err.message);
    return res.status(500).json({ error: 'Failed to load site stats' });
  }
}
