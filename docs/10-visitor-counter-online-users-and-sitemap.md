# 10 — Visitor Counter, Online Users & Sitemap

## 1. Overview (What & Why)
Three site-wide features, built to the professor's spoken rules from class:
1. **Visitor counter (IP-controlled):** Counts total visits since launch. Refreshing the page never adds to it; the same IP counts again only after **2 hours**.
2. **Online users:** How many browsers are on the site *right now* (e.g. 2 → 3 → 2 as people come and go). Logged-in and anonymous visitors both count.
3. **Sitemap:** A styled **HTML page at `/sitemap`** for people, built live from the database, plus the same links as **`/sitemap.xml`** for search engines.

Both counters are shown to everyone in the **footer**, and again in the Admin Console (`GET /api/admin/stats`, which also shows today's visits).

---

## 2. How Each Feature Works

### Visitor counter (`GET /api/visits/ping`)
1. `useSiteStats()` (`client/src/utils/useSiteStats.js`, called once in `App.jsx`) calls `GET /api/visits/ping` when the site opens and then every **30 seconds**. Because it lives in `App`, not in the footer, it also runs on the Admin Console (which has its own layout without a footer).
2. `statsController.pingVisit()` passes `req.ip` to `statsService.recordVisit(ip)`.
   - `req.ip` is the visitor's real address because `index.js` sets `app.set('trust proxy', 'loopback')` and the Vite proxy adds `X-Forwarded-For` (`xfwd: true` in `client/vite.config.js`).
3. `recordVisit` runs inside one transaction:
   ```sql
   INSERT INTO visitor_ips (ip_hash, last_counted_at) VALUES ($1, NOW())
   ON CONFLICT (ip_hash) DO UPDATE SET last_counted_at = NOW()
   WHERE visitor_ips.last_counted_at < NOW() - make_interval(hours => 2)
   RETURNING ip_hash
   ```
   - **New IP** → inserted → a row comes back → count it.
   - **Known IP, counted more than 2 hours ago** → updated → a row comes back → count it.
   - **Known IP, counted within 2 hours** (refresh, new tab) → the `WHERE` blocks the update → no row → **not counted**.
4. When it counts, the day's row in `visits` goes up by one:
   `INSERT INTO visits (day, count) VALUES (CURRENT_DATE, 1) ON CONFLICT (day) DO UPDATE SET count = visits.count + 1`.
5. The IP is stored as a **SHA-256 hash** (`visitor_ips.ip_hash`), not in plain text: enough to recognise a returning visitor without keeping personal data.

### Online users (in server memory)
1. On every ping, `statsController.getVisitorId()` reads the `campus_hub_vid` cookie (a random UUID, `HttpOnly`, `SameSite=Lax`), or creates it on the first visit.
2. `statsService.markOnline(visitorId)` stores "this browser was seen now" in a `Map` (`visitorId → time`).
3. `statsService.getOnlineCount()` removes entries older than **90 seconds** and returns how many are left.
4. **Why a cookie ID, not the IP?** Everyone on the campus Wi-Fi shares one public IP; counting IPs would show the whole class as 1 person.
5. **Why memory, not the database?** It is short-lived data that changes every few seconds; nothing needs to survive a restart.

### Sitemap (`/sitemap` and `/sitemap.xml`)
1. `sitemapService.getSitemapData()` queries PostgreSQL in parallel (`Promise.all`) for campuses, categories, **active** clubs, **published** posts of active clubs (no drafts / pending / rejected) and albums of active clubs.
2. `sitemapController.buildSitemapGroups()` turns the rows into named groups of `{ name, path, date }` links. Both sitemaps use this one function, so they always list the same URLs.
3. `GET /api/sitemap` → JSON groups → `client/src/views/SitemapView.jsx` renders them as a styled page at **`/sitemap`** (linked from the footer).
4. `GET /sitemap.xml` → the same links as `<urlset>` XML with escaped characters and `<lastmod>` dates, for search engines.
5. Nothing is hard-coded: publish a new event and it appears in both on the next request.

---

## 3. Files & Responsibilities
- `server/src/models/VisitorIp.js` — `visitor_ips` table (`ip_hash` primary key, `last_counted_at`)
- `server/src/services/statsService.js` — `recordVisit(ip)`, `getVisitTotals()`, `markOnline()`, `getOnlineCount()`
- `server/src/controllers/statsController.js` — `pingVisit` (public), `getAdminStats` (admin)
- `server/src/routes/visitRoutes.js`, `adminRoutes.js` — `/api/visits/ping`, `/api/admin/stats`
- `server/src/services/sitemapService.js`, `controllers/sitemapController.js`, `routes/sitemapRoutes.js` — `/api/sitemap` and `/sitemap.xml`
- `client/src/utils/useSiteStats.js` — React hook: 30-second ping, returns `{ totalVisits, onlineUsers }`
- `client/src/partials/Footer.jsx` — shows **Total visits** and **Online now** (from `App.jsx`), links to `/sitemap`
- `client/src/views/SitemapView.jsx` — the HTML sitemap page

---

## 4. Accuracy & Edge Cases
- **Visitor counter:** Two people behind the same IP (e.g. campus Wi-Fi) within 2 hours count as one visit. This is the IP rule the professor asked for.
- **Online users:** A closed tab stays counted for up to 90 seconds. A server restart empties the list; it refills within 30 seconds as browsers ping again.
- **Admin Console:** It has no footer, but the ping runs in `App.jsx` for every layout, so an admin on `/admin` is counted as online too.

---

## 5. 60-Second Oral-Exam Summary
- **Visitor counter = IP check in one SQL statement.** `INSERT … ON CONFLICT … DO UPDATE … WHERE last_counted_at < NOW() - 2 hours RETURNING`. A row back means "count it"; refresh within 2 hours returns nothing.
- **Online users = browsers that pinged in the last 90 seconds**, kept in a `Map` in server memory and identified by a random cookie ID.
- **Sitemap = one data function, two outputs:** an HTML page at `/sitemap` for people, XML at `/sitemap.xml` for search engines, both built live from PostgreSQL.
