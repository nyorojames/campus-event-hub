# 01 — Architecture & Database

## 1. Overview (What & Why)
**Campus Event Hub** uses a clean two-app architecture:
- **Backend (`server/`):** Express 5 REST API and static asset host. Owns authentication sessions, authorization, CSRF validation, Turkish-safe slug generation, visitor analytics, uploads, and the sitemap (`/api/sitemap` + `/sitemap.xml`).
- **Frontend (`client/`):** React 19 + Vite 8 Single-Page Application (View layer). Renders public and authenticated interfaces with `react-bootstrap` and `react-router-dom`. Hiding controls in React is strictly for UX; Express enforces all security.

Backend files follow strict **MVC + Service** separation:
- `routes/` → `controllers/` → `services/` → `models/` → PostgreSQL

---

## 2. End-to-End Request Flow (`GET /api/events`)
1. The browser requests `/api/events` on `http://localhost:5173`.
2. `client/vite.config.js` proxies `/api/*`, `/uploads/*`, and `/sitemap.xml` to `http://localhost:3000` (same origin in the browser, avoiding CORS issues for cookies and CSRF).
3. `server/src/index.js` runs core middleware (`helmet`, `express.json({ limit: '100kb' })`, `cookieParser`, `sessionMiddleware`, `doubleCsrfProtection`) and dispatches `/api/events` to `eventRoutes.js`.
4. `eventValidator.js` validates query parameters (`campus`, `category`) before the controller runs.
5. `postController.js` calls `postService.js`, which queries Sequelize models (`Post`, `Club`, `Campus`, `Category`, `User`) backed by PostgreSQL.
6. The controller returns JSON (`{ events: [...] }`), and React renders the event cards.

---

## 3. Database Schema (10 App Tables + `session`)

All tables are defined in `server/src/models/*.js` (and mirrored in `schema.sql`), wired in `server/src/models/index.js`, and created automatically if missing via `await sequelize.sync()` on both server startup and `npm run seed`.

| Table | Purpose | Key Constraints & Relations |
| --- | --- | --- |
| `users` | Students, club reps, admins | `email` unique, `role IN ('student', 'club_rep', 'admin')` (default `'student'`) |
| `campuses` | Predefined university campuses | `Ballıca`, `Canik`, `Kavak`; `name` & `slug` unique |
| `categories` | Event/announcement topics | `name` & `slug` unique |
| `clubs` | Student organizations | `campus_id → campuses.id` (`ON DELETE RESTRICT`), `is_active` soft deactivation |
| `club_reps` | Rep-to-club assignments (M:N) | Composite PK `(user_id, club_id)`, `ON DELETE CASCADE` |
| `posts` | Events and announcements | `type IN ('event','announcement')`, `status IN ('draft','pending','published','rejected')`, unique `slug` |
| `albums` | Club photo galleries | `club_id → clubs.id` (`RESTRICT`), optional `post_id → posts.id` (`SET NULL`) |
| `photos` | Images inside albums | `album_id → albums.id` (`CASCADE`), stores `/uploads/...` path string |
| `saved_events` | Student event bookmarks | Composite PK `(user_id, post_id)`, `ON DELETE CASCADE` |
| `visits` | Daily visit counts | `day DATE PRIMARY KEY`, `count >= 0` |
| `visitor_ips` | When each visitor IP was last counted (2-hour rule) | `ip_hash TEXT PRIMARY KEY` (SHA-256), `last_counted_at` |
| `session` | Express login sessions | Auto-created/managed by `connect-pg-simple` using `server/src/db/pool.js` |

### Why One `db/pool.js` Alongside Sequelize?
Sequelize manages its own PostgreSQL connection pool for all 11 application models. `connect-pg-simple` expects a raw `pg.Pool`, so `server/src/db/pool.js` exists solely for `server/src/middleware/session.js`.

### Composite Indexes for Fast Queries
Defined in both `schema.sql` and Sequelize models:
- `idx_posts_public_events` on `posts(type, status, starts_at)`
- `idx_posts_club_status` on `posts(club_id, status)`
- `idx_posts_status_created` on `posts(status, created_at)`
- `idx_clubs_active_campus` on `clubs(is_active, campus_id)`
- `idx_albums_club` on `albums(club_id)`
- `idx_photos_album` on `photos(album_id)`
- `idx_club_reps_club` on `club_reps(club_id)`

---

## 4. Files & Responsibilities
- `server/src/index.js` — Express app entry point, middleware order, `/uploads` static mount, resource routers, JSON 404 & global error fallback
- `server/src/db/sequelize.js` — Sequelize PostgreSQL connection using `DATABASE_URL`
- `server/src/db/pool.js` — `pg.Pool` used exclusively by `connect-pg-simple`
- `server/src/db/seed.js` — Idempotent (`findOrCreate`) seed script populating all 10 tables plus gallery images in `server/uploads/seed/` (real photos copied from `server/src/db/seed-images/`, credited in `CREDITS.md` there, and one generated SVG placeholder). Event dates are relative to the day the seed runs: past events use negative offsets, and upcoming published events start 9 or more days later
- `server/src/models/*.js` — Model definitions, Sequelize validations, indexes, and `index.js` associations
- `server/src/services/*.js` — Reusable ORM queries and database transactions (no `req`/`res`)
- `server/src/utils/dbErrors.js` — Normalizes Sequelize/`pg` errors (`23505` unique → `409`, `23503`/`23001` FK/restrict → `400`/`409`, validation errors → `400`)
- `client/vite.config.js` — Dev proxy forwarding `/api`, `/uploads`, and `/sitemap.xml` to Express

---

## 5. Two-Layer Validation & Seed Safety
1. **Boundary validation (`express-validator`):** `server/src/middleware/validators/*.js` validates shapes, lengths, IDs, URLs, and normalizes optional empty strings (`emptyToNull`) before controllers execute.
2. **Model validation (Sequelize):** Model validators (`isEmail`, `isIn`, `isUrl`, `len`, `min`, `is`) enforce invariants even when called internally by services or `seed.js`.
3. **Auto-sync safety:** Both `index.js` and `seed.js` call `await sequelize.sync()` (creates missing tables without `{ force: true }`, preserving existing rows), then `ensureCheckConstraints()` from `server/src/db/constraints.js`. Sequelize's `validate: { isIn }` only runs in JavaScript, so this adds the same `CHECK` constraints as `schema.sql` (`users_role_check`, `posts_type_check`, `posts_status_check`, `visits_count_check`) if they are missing.

---

## 6. 60-Second Oral-Exam Summary
- **Backend owns truth & security; React is only the View layer** communicating through `/api/*` via Vite's same-origin proxy.
- **Separation is clean:** Routes handle URLs/middleware → Controllers handle HTTP → Services run Sequelize queries/transactions → Models enforce schemas/relations.
- **Database integrity is enforced twice** (at HTTP input via `express-validator` and inside PostgreSQL/Sequelize via `CHECK` constraints, `ON DELETE` rules, composite PKs, and `sequelize.sync()`).
