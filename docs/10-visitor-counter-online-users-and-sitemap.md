# 10 — Visitor Counter, Online Users & Sitemap

## 1. Overview (What & Why)
Three site-wide features, built to the professor's spoken rules from class:
1. **Visitor counter (IP-controlled):** Counts total visits since launch. Refreshing the page never adds to it; the same IP counts again only after **2 hours**.
2. **Online users:** How many browsers are on the site *right now* (e.g. 2 → 3 → 2 as people come and go). Logged-in and anonymous visitors both count.
3. **Sitemap:** A styled **HTML page at `/sitemap`**, built live from the database every time it opens.

Both counters are shown to everyone in the **footer**, and again in the Admin Console, which also shows today's visits. Both use the same ping: `App.jsx` passes its numbers to the footer and to `AdminView`.

---

## 2. How Each Feature Works

### Visitor counter (`GET /api/visits/ping`)
1. `useSiteStats()` (`client/src/utils/useSiteStats.js`, called once in `App.jsx`) calls `GET /api/visits/ping` when the site opens and then every **30 seconds**. Because it lives in `App`, not in the footer, it also runs on the Admin Console (which has its own layout without a footer).
2. `statsController.pingVisit()` passes `req.ip` to `statsService.recordVisit(ip)`.
   - `req.ip` is the visitor's real address because `index.js` sets `app.set('trust proxy', 'loopback')` and the Vite proxy adds `X-Forwarded-For` (`xfwd: true` in `client/vite.config.js`).
3. `recordVisit` does three plain Sequelize steps:
   1. `VisitorIp.findByPk(ipHash)`. If the row exists **and** `last_counted_at` is less than 2 hours ago (refresh, new tab) → return `false`, **not counted**.
   2. Otherwise (new IP, or counted more than 2 hours ago) → `VisitorIp.upsert({ ip_hash, last_counted_at: new Date() })` remembers the time.
   3. `Visit.findOrCreate({ where: { day: today } })` gets today's row in `visits`, then `visit.increment('count')` adds one.
4. `getVisitTotals()` returns `Visit.sum('count')` (all-time total) and today's row (`Visit.findByPk(today)`).
5. The IP is stored as a **SHA-256 hash** (`visitor_ips.ip_hash`), not in plain text: enough to recognise a returning visitor without keeping personal data.

### Online users (in server memory)
1. On every ping, `statsController.getVisitorId()` reads the `campus_hub_vid` cookie (a random UUID, `HttpOnly`, `SameSite=Lax`), or creates it on the first visit.
2. `statsService.markOnline(visitorId)` stores "this browser was seen now" in a `Map` (`visitorId → time`).
3. `statsService.getOnlineCount()` removes entries older than **90 seconds** and returns how many are left.
4. **Why a cookie ID, not the IP?** Everyone on the campus Wi-Fi shares one public IP; counting IPs would show the whole class as 1 person.
5. **Why memory, not the database?** It is short-lived data that changes every few seconds; nothing needs to survive a restart.

### Sitemap (`/sitemap`)
1. `sitemapService.getSitemapData()` queries PostgreSQL in parallel (`Promise.all`) for campuses, categories, **active** clubs, **published** posts of active clubs (no drafts / pending / rejected) and albums of active clubs.
2. `sitemapController.buildSitemapGroups()` turns the rows into named groups of `{ name, path }` links.
3. `GET /api/sitemap` → JSON groups → `client/src/views/SitemapView.jsx` renders them as a styled page at **`/sitemap`** (linked from the footer).
4. Nothing is hard-coded: publish a new event and it appears on the page the next time it opens.

---

## 3. Files & Responsibilities
- `server/src/models/VisitorIp.js` — `visitor_ips` table (`ip_hash` primary key, `last_counted_at`)
- `server/src/services/statsService.js` — `recordVisit(ip)`, `getVisitTotals()`, `markOnline()`, `getOnlineCount()`
- `server/src/controllers/statsController.js` — `pingVisit`: counts the visit, marks the browser online, returns the numbers
- `server/src/routes/visitRoutes.js`, `adminRoutes.js` — `/api/visits/ping`
- `server/src/services/sitemapService.js`, `controllers/sitemapController.js`, `routes/sitemapRoutes.js` — `/api/sitemap`
- `client/src/utils/useSiteStats.js` — React hook: 30-second ping, returns `{ totalVisits, todayVisits, onlineUsers }`
- `client/src/partials/Footer.jsx` — shows **Total visits** and **Online now** (from `App.jsx`), links to `/sitemap`
- `client/src/views/SitemapView.jsx` — the HTML sitemap page

---

## 4. Accuracy & Edge Cases
- **Visitor counter:** Two people behind the same IP (e.g. campus Wi-Fi) within 2 hours count as one visit. This is the IP rule the professor asked for.
- **Online users:** A closed tab stays counted for up to 90 seconds. A server restart empties the list; it refills within 30 seconds as browsers ping again.
- **Admin Console:** It has no footer, but the ping runs in `App.jsx` for every layout, so an admin on `/admin` is counted as online too.

---

## 5. 60-Second Oral-Exam Summary
- **Visitor counter = look up the IP, then decide.** `findByPk` the hashed IP; if it was counted less than 2 hours ago, stop. Otherwise save the new time and `increment` today's row in `visits`.
- **Online users = browsers that pinged in the last 90 seconds**, kept in a `Map` in server memory and identified by a random cookie ID.
- **Sitemap = an HTML page at `/sitemap`**, filled from `GET /api/sitemap`, which queries PostgreSQL on every request.
