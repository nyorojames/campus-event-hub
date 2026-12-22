# Oral Exam Quick-Reference (`QA_PREP.md`)

Concise **Soru-Cevap** study sheet for 15 likely oral-exam questions.
For deep feature-by-feature walkthroughs, file lists, and database tables, see **[`docs/README.md`](docs/README.md)**.

---

## Questions & Crisp Answers

### 1. How does a login session work, and where is it stored?
- **Where stored:** In PostgreSQL's `session` table (`sid`, `sess`, `expire`) managed by `connect-pg-simple` (`server/src/middleware/session.js`, connecting with `DATABASE_URL`).
- **How it works:** On login/register (`authController.js`), Express verifies credentials, regenerates the session ID (`req.session.regenerate` to prevent session fixation), saves `req.session.userId`, and sends a signed `HttpOnly`, `SameSite=Lax` cookie (`connect.sid`) containing only the session ID. Later requests load the session from PostgreSQL and `GET /api/me` returns fresh `{ id, name, email, role }`. Logout destroys the DB row and clears the cookie.
- **Deep dive:** [`docs/02-authentication-and-sessions.md`](docs/02-authentication-and-sessions.md)

### 2. Why `bcrypt` instead of a plain or SHA hash?
- Plain/SHA hashes are designed to run extremely fast (billions of guesses/sec on GPUs) and lack unique per-user salts unless added manually.
- `bcrypt.hash(password, 10)` (`SALT_ROUNDS = 10`, run by the `beforeValidate` hook in `models/User.js`; inputs capped at 72 chars in `authValidator.js`) automatically embeds a random per-user salt and runs $2^{10}$ slow rounds, making offline brute-force attacks vastly harder if the `users` table leaks.
- **Deep dive:** [`docs/02-authentication-and-sessions.md`](docs/02-authentication-and-sessions.md)

### 3. What is CSRF, and how does your token check stop it?
- **The attack:** Because browsers automatically attach cookies (`connect.sid`) to same-site requests, a malicious site could trick a logged-in student's browser into submitting a forged `POST`/`DELETE` request.
- **Our defense (`csrf-csrf` double-submit cookie):** Write requests (`POST`, `PUT`, `PATCH`, `DELETE`) on `/api` must include an `X-CSRF-Token` header fetched from `GET /api/csrf-token` (`client/src/utils/api.js`) that matches an `HttpOnly`, HMAC-signed cookie (`CSRF_SECRET` + session ID). Foreign sites cannot read `/api/csrf-token` (Same-Origin Policy), read `HttpOnly` cookies, or forge the HMAC—so bad requests fail with `403 Invalid or missing CSRF token`.
- **Deep dive:** [`docs/04-csrf-protection.md`](docs/04-csrf-protection.md)

### 4. Why cookie sessions rather than JWT here?
- Storing JWTs in `localStorage` exposes them to XSS JavaScript theft, and stateless JWTs cannot be immediately revoked on logout or role downgrade without server state anyway.
- `HttpOnly` cookie sessions stay hidden from JavaScript, revoke instantly in PostgreSQL, track active sessions for online users, and make server CSRF protection genuinely necessary.
- **Deep dive:** [`docs/02-authentication-and-sessions.md`](docs/02-authentication-and-sessions.md)

### 5. How does your slug function handle `ı`, `ş` or duplicate titles?
- **Turkish order matters:** `slugify()` (`server/src/utils/slugify.js`) maps `ç Ç ğ Ğ ı I İ i ö Ö ş Ş ü Ü` to ASCII (`c`, `g`, `i`, `o`, `s`, `u`) **before** `.toLowerCase()`, preventing JS from turning `İ` into `'i\u0307'`. Then it strips accents (`NFKD`), replaces non-`[a-z0-9]` with `-`, trims/caps at 80 chars, and falls back to `'post'`.
- Example: `"Yapay Zeka Çalıştayı: Işık & Gölge!"` → **`"yapay-zeka-calistayi-isik-golge"`**.
- **Duplicates:** `generateUniqueSlug(title, slugExists)` queries PostgreSQL and appends `-2`, `-3`, ... if taken (and `UNIQUE (slug)` in the database is the final guarantee).
- **Deep dive:** [`docs/05-slugify-and-urls.md`](docs/05-slugify-and-urls.md)

### 6. How do you stop a rep from editing another club's posts?
- Every protected post/album/photo route runs `requireLogin` → `requireClubOwnership(resolver)` (`server/src/middleware/authMiddleware.js`).
- `getClubIdFromPostParam` ignores any `clubId` in `req.body` and queries PostgreSQL (`findPostClubId`) for the post's real club. Students and admins get `403` (admins approve content, they don't create it); a `club_rep` must have a `(req.user.id, clubId)` row in `club_reps`, or Express returns `403`.
- **Deep dive:** [`docs/03-authorization-roles-and-ownership.md`](docs/03-authorization-roles-and-ownership.md)

### 7. Why is hiding a button in React not enough?
- React executes in the user's browser: anyone can navigate directly to `/admin`, tamper with React state in DevTools, or call `/api/admin/...` via `curl` or `fetch`. Client guards (`Navbar.jsx`, `ProtectedRoute.jsx`) are UX only; Express middleware enforces real `401`/`403` security.
- **Deep dive:** [`docs/03-authorization-roles-and-ownership.md`](docs/03-authorization-roles-and-ownership.md)

### 8. How does the post approval flow work, and who can do each step?
- **Flow:** `draft → pending → published` or `rejected` (storing `reviewed_by` + `rejection_reason`), and `published --(edit)--> pending`.
- **Permissions:** Only the owning `club_rep` can create/save drafts (`POST /api/posts`), edit (`PUT /api/posts/:postId`), and submit (`POST /api/posts/:postId/submit`); `requireClubOwnership` answers `403` to students and admins. Only **`admin`** (`requireRole('admin')` on `/api/admin/posts/:postId/approve` and `/reject`) can publish or reject pending posts.
- **Deep dive:** [`docs/06-events-announcements-and-approval.md`](docs/06-events-announcements-and-approval.md)

### 9. How do you count visitors and online users, and how accurate is it?
- **Visitors (IP check):** `useSiteStats()` (called in `App.jsx`, so on every page) calls `GET /api/visits/ping` on open and every 30 s. `statsService.recordVisit(req.ip)` looks up the hashed IP with `VisitorIp.findByPk`. If it was counted less than 2 hours ago (a refresh), it stops. Otherwise it saves the new time (`upsert`) and adds one to today's row in `visits` (`findOrCreate` + `increment`). IPs are stored as SHA-256 hashes.
- **Online users:** each browser gets a random `campus_hub_vid` cookie; every ping puts it in a `Map` with the time. `getOnlineCount()` counts entries seen in the last 90 s. A cookie ID, not the IP, because the whole campus Wi-Fi shares one IP.
- **Where shown:** only in the footer on every page (Toplam ziyaret, Bugünkü ziyaret, Şu an çevrimiçi). The ping returns `{ totalVisits, todayVisits, onlineUsers }`.
- **Limits:** people sharing an IP within 2 hours count as one visit; a closed tab stays "online" up to 90 s; a server restart empties the online list until the next pings.
- **Deep dive:** [`docs/10-visitor-counter-online-users-and-sitemap.md`](docs/10-visitor-counter-online-users-and-sitemap.md)

### 10. What stops someone uploading a malicious file?
Four layers (`albumRoutes.js`, `uploadMiddleware.js`, `albumController.js`):
1. `CSRF` + `requireLogin` + `requireClubOwnership` run *before* `multer` reads bytes.
2. `multer.memoryStorage()` enforces max `5 MB` per file, max `10` files, and JPEG/PNG/WebP MIME + extension filters.
3. `detectImageExtension(buffer)` verifies actual JPEG/PNG/WebP magic bytes before any disk write.
4. Files save under random UUID names (`server/uploads/gallery/<uuid>.<ext>`) served read-only (`dotfiles: 'deny'`, `helmet` `nosniff`).
- **Deep dive:** [`docs/08-image-gallery-and-uploads.md`](docs/08-image-gallery-and-uploads.md)

### 11. Why one `posts` table for events and announcements?
Both share club ownership, author/reviewer foreign keys, category/campus filters, unique slugs, and the exact same admin moderation queue. `type` (`'event'` vs `'announcement'`) distinguishes them while event-only columns (`starts_at`, `venue`) stay `NULL` for announcements—avoiding duplicated tables, routes, and queues.
- **Deep dive:** [`docs/06-events-announcements-and-approval.md`](docs/06-events-announcements-and-approval.md)

### 12. How is the sitemap generated?
`getSitemapData()` (`server/src/services/sitemapService.js`) queries live PostgreSQL for campuses, categories, active clubs, published posts of active clubs and their albums (no drafts, unapproved posts or deactivated clubs). `buildSitemapGroups()` in `sitemapController.js` turns the rows into link groups, and `GET /api/sitemap` sends them to the styled HTML page at **`/sitemap`** (`SitemapView.jsx`, linked in the footer).
- **Deep dive:** [`docs/10-visitor-counter-online-users-and-sitemap.md`](docs/10-visitor-counter-online-users-and-sitemap.md)

### 13. If I ask you to add a new role or change a rule right now, where would you do it?
- **Database (`schema.sql`):** Update the `role` `CHECK` constraint (`users_role_check`) to allow the new role.
- **Server validation & guards (`server/src/middleware/validators/userValidator.js`, `server/src/middleware/authMiddleware.js`, `server/src/routes/*Routes.js`):** Update `updateUserRoleRules`, `requireRole(...)`, or `requireClubOwnership`.
- **Frontend UI (`client/src/App.jsx`, `Navbar.jsx`, `client/src/components/admin/UsersManager.jsx`, `client/src/i18n/translations.js`):** Update `<ProtectedRoute allowedRoles={...}>`, role badges/action buttons, and TR/EN labels.

### 14. Do you use Sequelize hooks?
- **Yes, on `User` (`server/src/models/User.js`).** A hook is a function Sequelize runs automatically at a point in a model's life cycle (before validate, before create, after save…).
- Code sets a **virtual** field `password` (no column in the table). The `beforeValidate` hook hashes it with bcrypt into `password_hash` and clears the plain value. Register (`userService.createUser`) and the seed both rely on it, so no code path can save a plain-text password.
- **Why `beforeValidate` and not `beforeCreate`?** Sequelize's order is `beforeValidate → validate → beforeCreate → INSERT`. `password_hash` is `allowNull: false`, so it must be filled in before validation.

### 15. What kinds of validation do you use?
Three layers, and each rule is written only once per layer:
1. **Browser (HTML):** `required`, `minLength`, `maxLength`, `type="email"`, `accept=` in the React forms. Convenience only: Postman/curl skip it.
2. **`express-validator`** (`server/src/middleware/validators/*.js`), in the route chain before the controller. The real check for everything a user sends; it also sanitizes (`trim`, `toLowerCase`, `toInt`). Failure → `400` and the controller never runs.
3. **PostgreSQL constraints:** `NOT NULL`, `UNIQUE` (duplicate email → `409`), foreign keys, and `CHECK` for the allowed roles, post types and statuses (`schema.sql`). The last line of defence if the code has a bug.
- **Why no Sequelize `validate: {...}` rules?** They repeated express-validator, and the two had drifted apart (e.g. title 160 vs 200 characters). Now a length or format rule lives in one file.
- Uploads add `multer` size/count/type limits plus a magic-byte check.

---

## Quick Live-Change Cheat Sheet

| Common Professor Request | Exact File(s) to Open |
| --- | --- |
| Change password length or login rate limit | `server/src/middleware/validators/authValidator.js`, `server/src/middleware/rateLimitMiddleware.js` |
| Protect a new admin or rep endpoint | `server/src/routes/adminRoutes.js` or `repRoutes.js` + `server/src/middleware/authMiddleware.js` |
| Change upload max file size or photo count | `server/src/middleware/uploadMiddleware.js` (`MAX_FILE_SIZE_BYTES`, `MAX_PHOTOS_PER_UPLOAD`) |
| Stop published edits from requiring re-approval | `server/src/controllers/postController.js` (`editPost`) & `client/src/components/rep/CreatePostForm.jsx` |
| Change online-user window (currently 90 s) | `server/src/services/statsService.js` (`ONLINE_WINDOW_MS`) |
| Change how long before the same IP counts again (currently 2 h) | `server/src/services/statsService.js` (`VISIT_WINDOW_HOURS`) |
| Change default UI language or add UI strings | `client/src/i18n/LanguageContext.jsx`, `client/src/i18n/translations.js` |
