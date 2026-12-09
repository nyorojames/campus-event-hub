# Oral Exam Quick-Reference (`QA_PREP.md`)

Concise **Soru-Cevap** study sheet for all **13 Section 9 oral-exam questions** in `PLAN.md`.
For deep feature-by-feature walkthroughs, file lists, and database tables, see **[`docs/README.md`](docs/README.md)**.

---

## Section 9 Questions & Crisp Answers

### 1. How does a login session work, and where is it stored?
- **Where stored:** In PostgreSQL's `session` table (`sid`, `sess`, `expire`) managed by `connect-pg-simple` (`server/src/middleware/session.js` + `server/src/db/pool.js`).
- **How it works:** On login/register (`authController.js`), Express verifies credentials, regenerates the session ID (`req.session.regenerate` to prevent session fixation), saves `req.session.userId`, and sends a signed `HttpOnly`, `SameSite=Lax` cookie (`connect.sid`) containing only the session ID. Later requests load the session from PostgreSQL and `GET /api/me` returns fresh `{ id, name, email, role }`. Logout destroys the DB row and clears the cookie.
- **Deep dive:** [`docs/02-authentication-and-sessions.md`](docs/02-authentication-and-sessions.md)

### 2. Why `bcrypt` instead of a plain or SHA hash?
- Plain/SHA hashes are designed to run extremely fast (billions of guesses/sec on GPUs) and lack unique per-user salts unless added manually.
- `bcrypt.hash(password, 10)` (`SALT_ROUNDS = 10` in `authController.js`, inputs capped at 72 chars in `authValidator.js`) automatically embeds a random per-user salt and runs $2^{10}$ slow rounds, making offline brute-force attacks vastly harder if the `users` table leaks.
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
- **Duplicates:** `generateUniqueSlug(title, slugExists)` queries PostgreSQL and appends `-2`, `-3`, ... if taken (controllers also retry on `23505` races).
- **Deep dive:** [`docs/05-slugify-and-urls.md`](docs/05-slugify-and-urls.md)

### 6. How do you stop a rep from editing another club's posts?
- Every protected post/album/photo route runs `requireLogin` → `requireClubOwnership(resolver)` (`server/src/middleware/authMiddleware.js`).
- `getClubIdFromPostParam` ignores any `clubId` in `req.body` and queries PostgreSQL (`findPostClubId`) for the post's real club. Admins pass; a `club_rep` must have a `(req.user.id, clubId)` row in `club_reps`, or Express returns `403`.
- **Deep dive:** [`docs/03-authorization-roles-and-ownership.md`](docs/03-authorization-roles-and-ownership.md)

### 7. Why is hiding a button in React not enough?
- React executes in the user's browser: anyone can navigate directly to `/admin`, tamper with React state in DevTools, or call `/api/admin/...` via `curl` or `fetch`. Client guards (`Navbar.jsx`, `ProtectedRoute.jsx`) are UX only; Express middleware enforces real `401`/`403` security.
- **Deep dive:** [`docs/03-authorization-roles-and-ownership.md`](docs/03-authorization-roles-and-ownership.md)

### 8. How does the post approval flow work, and who can do each step?
- **Flow:** `draft → pending → published` or `rejected` (storing `reviewed_by` + `rejection_reason`), and `published --(edit)--> pending`.
- **Permissions:** Owning `club_rep` or `admin` can create/save drafts (`POST /api/posts`), edit (`PUT /api/posts/:postId`), and submit (`POST /api/posts/:postId/submit`). Only **`admin`** (`requireRole('admin')` on `/api/admin/posts/:postId/approve` and `/reject`) can publish or reject pending posts.
- **Deep dive:** [`docs/06-events-announcements-and-approval.md`](docs/06-events-announcements-and-approval.md)

### 9. How do you count visitors and online users, and how accurate is it?
- **Visitors (`visits` table):** `Footer.jsx` calls `GET /api/visits/ping`; if `campus_hub_visited` cookie lacks today's date (`YYYY-MM-DD`), Express sets it and increments `visits` via `ON CONFLICT (day) DO UPDATE`.
- **Online users (`session` table):** `touchSessionActivity` updates `req.session.lastSeen` (throttled to 60s; `Footer.jsx` pings every 2m while logged in), and `GET /api/admin/stats` counts distinct `sess->>'userId'` active in the last 5 minutes.
- **Limits:** Cookie deletion/incognito/bots inflate visits; shared lab PCs undercount; `onlineUsers` counts authenticated sessions only (`saveUninitialized: false`) and lingers up to 5 minutes if a tab closes without Logout.
- **Deep dive:** [`docs/10-visitor-counter-online-users-and-sitemap.md`](docs/10-visitor-counter-online-users-and-sitemap.md)

### 10. What stops someone uploading a malicious file?
Four layers (`albumRoutes.js`, `uploadMiddleware.js`, `albumController.js`):
1. `CSRF` + `requireLogin` + `requireClubOwnership` run *before* `multer` reads bytes.
2. `multer.memoryStorage()` enforces max `5 MB` per file, max `10` files, and JPEG/PNG/WebP MIME + extension filters.
3. `detectImageExtension(buffer)` verifies actual JPEG/PNG/WebP magic bytes before any disk write.
4. Files save under random UUID names (`server/uploads/<uuid>.<ext>`) served read-only (`dotfiles: 'deny'`, `helmet` `nosniff`).
- **Deep dive:** [`docs/08-image-gallery-and-uploads.md`](docs/08-image-gallery-and-uploads.md)

### 11. Why one `posts` table for events and announcements?
Both share club ownership, author/reviewer foreign keys, category/campus filters, unique slugs, and the exact same admin moderation queue. `type` (`'event'` vs `'announcement'`) distinguishes them while event-only columns (`starts_at`, `venue`) stay `NULL` for announcements—avoiding duplicated tables, routes, and queues.
- **Deep dive:** [`docs/06-events-announcements-and-approval.md`](docs/06-events-announcements-and-approval.md)

### 12. How is the sitemap generated?
`GET /sitemap.xml` runs `getSitemapData()` (`server/src/services/sitemapService.js`) querying live PostgreSQL for campuses, categories, active clubs, published posts of active clubs, and active club albums—explicitly excluding drafts, unapproved posts, and deactivated clubs—and returns escaped XML (`Content-Type: application/xml; charset=utf-8`).
- **Deep dive:** [`docs/10-visitor-counter-online-users-and-sitemap.md`](docs/10-visitor-counter-online-users-and-sitemap.md)

### 13. If I ask you to add a new role or change a rule right now, where would you do it?
- **Database (`schema.sql` + `server/src/models/User.js`):** Update the `role` enum (`CHECK` constraint in `schema.sql` and `server/src/db/constraints.js`, and Sequelize `isIn`).
- **Server validation & guards (`server/src/middleware/validators/userValidator.js`, `server/src/middleware/authMiddleware.js`, `server/src/routes/*Routes.js`):** Update `updateUserRoleRules`, `requireRole(...)`, or `requireClubOwnership`.
- **Frontend UI (`client/src/App.jsx`, `Navbar.jsx`, `client/src/components/admin/UsersManager.jsx`, `client/src/i18n/translations.js`):** Update `<ProtectedRoute allowedRoles={...}>`, role badges/action buttons, and TR/EN labels.

---

## Quick Live-Change Cheat Sheet

| Common Professor Request | Exact File(s) to Open |
| --- | --- |
| Change password length or login rate limit | `server/src/middleware/validators/authValidator.js`, `server/src/middleware/rateLimitMiddleware.js` |
| Protect a new admin or rep endpoint | `server/src/routes/adminRoutes.js` or `repRoutes.js` + `server/src/middleware/authMiddleware.js` |
| Change upload max file size or photo count | `server/src/middleware/uploadMiddleware.js` (`MAX_FILE_SIZE_BYTES`, `MAX_PHOTOS_PER_UPLOAD`) |
| Stop published edits from requiring re-approval | `server/src/controllers/postController.js` (`editPost`) & `client/src/components/rep/CreatePostForm.jsx` |
| Change online-user active window (currently 5 min) | `server/src/services/statsService.js` (`ONLINE_WINDOW_MS`) |
| Change default UI language or add UI strings | `client/src/i18n/LanguageContext.jsx`, `client/src/i18n/translations.js` |
