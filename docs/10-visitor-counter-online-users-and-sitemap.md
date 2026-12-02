# 10 — Visitor Counter, Online Users & Sitemap

## 1. Overview (What & Why)
Three platform-level features complete the remaining rubric items:
1. **Daily Unique Visitor Counter (`visits` table):** Counts one visit per browser per calendar day using a silent cookie + ping endpoint.
2. **Online Users Counter (`session` table):** Counts distinct logged-in users active within the last 5 minutes.
3. **Dynamic XML Sitemap (`/sitemap.xml`):** Generates a database-backed XML sitemap listing public filters, active clubs, published posts, and active albums.

For least-privilege security, **visit totals and live online user counts are shown only inside the Admin Console (`GET /api/admin/stats`)**, not exposed on the public footer.

---

## 2. How Each Feature Works

### Daily Visitor Counter (`GET /api/visits/ping`)
1. `Footer.jsx` sends a silent `GET /api/visits/ping` once on mount (`204 No Content`).
2. `statsController.recordVisit()` computes `today = getLocalDateKey()` (`YYYY-MM-DD`).
3. If `req.cookies.campus_hub_visited !== today`:
   - Sets an `HttpOnly`, `SameSite=Lax` cookie `campus_hub_visited=today` (24-hour `maxAge`).
   - Calls `statsService.incrementTodayVisit()`, running an atomic PostgreSQL upsert:
     `INSERT INTO visits (day, count) VALUES (CURRENT_DATE, 1) ON CONFLICT (day) DO UPDATE SET count = visits.count + 1`.

### Online Users Counter (5-Minute Window)
1. For every authenticated request, `touchSessionActivity` middleware (`server/src/middleware/visitMiddleware.js`) writes `req.session.lastSeen = Date.now()`, **throttled to once every 60 seconds** so PostgreSQL is not updated on every single asset/API click.
2. While logged in, `Footer.jsx` sends a silent ping every 2 minutes (`120_000 ms`) so open tabs stay counted even if the user pauses clicking.
3. `statsService.getOnlineUsersCount()` queries PostgreSQL's `session` JSONB column (`connect-pg-simple`):
   - `expire > NOW()` AND `sess->>'userId' IS NOT NULL` AND `(sess->>'lastSeen')::bigint >= (now - 5 min)`.

### Dynamic XML Sitemap (`GET /sitemap.xml`)
1. `sitemapService.getSitemapData()` queries PostgreSQL in parallel (`Promise.all`) for:
   - Static public pages (`/`, `/announcements`, `/clubs`)
   - Campuses (`/?campus=:slug`) and Categories (`/?category=:slug`)
   - Active clubs (`/clubs/:slug`, `is_active = true`)
   - Published posts from active clubs (`/events/:slug`, `/announcements/:slug`, excluding drafts, pending, and rejected posts)
   - Active clubs' albums (`/albums/:slug`)
2. `sitemapController.js` formats valid XML (`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`), escapes XML special characters (`&`, `<`, `>`, `"`, `'`), attaches `<lastmod>YYYY-MM-DD</lastmod>`, and responds with `Content-Type: application/xml; charset=utf-8`.
3. `client/vite.config.js` proxies `/sitemap.xml` to Express so `http://localhost:5173/sitemap.xml` works identically.

---

## 3. Files & Responsibilities
- `server/src/middleware/visitMiddleware.js` — `VISITOR_COOKIE_NAME`, `getLocalDateKey`, throttled `touchSessionActivity`
- `server/src/services/statsService.js` — `incrementTodayVisit`, `getVisitTotals`, `getOnlineUsersCount`
- `server/src/controllers/statsController.js` — `recordVisit` (`204`), admin-only `getAdminStats` (`Cache-Control: no-store`)
- `server/src/routes/visitRoutes.js`, `adminRoutes.js` — Public `/api/visits/ping` and admin `/api/admin/stats`
- `server/src/services/sitemapService.js` & `controllers/sitemapController.js` & `routes/sitemapRoutes.js` — Dynamic DB sitemap generation
- `client/src/partials/Footer.jsx` — Sends initial visit ping, 2-minute heartbeat while signed in, and renders the `/sitemap.xml` link

---

## 4. Accuracy & Edge Cases
- **Visitor counter limits:** Clearing cookies, using incognito windows, switching browsers, or automated crawlers that ignore cookies inflate counts; multiple students sharing one browser profile undercount.
- **Online user counter limits:** Because `saveUninitialized: false`, logged-out visitors have no `session` row—only authenticated accounts appear in `onlineUsers`. A user who closes their browser tab without clicking Logout remains counted until the 5-minute window expires.
- **Missing `session` table safety:** `getOnlineUsersCount()` catches PostgreSQL error `42P01` (`undefined_table`) and safely returns `0` on a brand-new DB before the first login.

---

## 5. 60-Second Oral-Exam Summary
- **Visitors are deduplicated per browser per day** via `HttpOnly` cookie `campus_hub_visited=YYYY-MM-DD` + atomic PostgreSQL `ON CONFLICT DO UPDATE` upsert.
- **Online users count distinct active authenticated sessions** in `session` whose `lastSeen` timestamp (throttled to 60s writes + 2m heartbeat) is within 5 minutes.
- **`/sitemap.xml` queries live PostgreSQL data** and explicitly excludes drafts, unapproved posts, and deactivated clubs.
