import {
  getOnlineUsersCount,
  getVisitTotals,
  incrementTodayVisit,
} from '../models/statsModel.js';
import {
  VISITOR_COOKIE_NAME,
  getLocalDateKey,
} from '../middleware/visitMiddleware.js';

/** Track one visit per visitor cookie per day and return total/today visits + online users. */
export async function getSiteStats(req, res) {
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

    const [totals, onlineUsers] = await Promise.all([
      getVisitTotals(),
      getOnlineUsersCount(),
    ]);

    return res.json({
      totalVisits: totals.total_visits,
      todayVisits: totals.today_visits,
      onlineUsers,
    });
  } catch (err) {
    console.error('Load site stats failed:', err.message);
    return res.status(500).json({ error: 'Failed to load site stats' });
  }
}
