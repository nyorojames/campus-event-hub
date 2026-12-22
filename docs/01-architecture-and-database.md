# 01 — Architecture & Database

## 1. Overview (What & Why)
**Campus Event Hub** uses a clean two-app architecture:
- **Backend (`server/`):** Express 5 REST API and static asset host. Owns authentication sessions, authorization, CSRF validation, Turkish-safe slug generation, visitor analytics, uploads, and the sitemap data (`/api/sitemap`).
- **Frontend (`client/`):** React 19 + Vite 8 Single-Page Application (View layer). Renders public and authenticated interfaces with `react-bootstrap` and `react-router-dom`. Hiding controls in React is strictly for UX; Express enforces all security.

Backend files follow strict **MVC + Service** separation:
- `routes/` → `controllers/` → `services/` → `models/` → PostgreSQL

---

## 2. End-to-End Request Flow (`GET /api/events`)
1. The browser requests `/api/events` on `http://localhost:5173`.
2. `client/vite.config.js` proxies `/api/*` and `/uploads/*` to `http://localhost:3000` (same origin in the browser, avoiding CORS issues for cookies and CSRF).
3. `server/src/index.js` runs core middleware (`helmet`, `express.json({ limit: '100kb' })`, `cookieParser`, `sessionMiddleware`, `doubleCsrfProtection`) and dispatches `/api/events` to `eventRoutes.js`.
4. `listPublicEvents` in `postController.js` cleans the `campus` and `category` query values with `cleanSlug` (`server/src/utils/slugify.js`): trimmed and lower-cased, and an empty value becomes `null` (no filter).
5. The controller calls `findUpcomingPublishedEvents` in `postService.js`, which queries Sequelize models (`Post`, `Club`, `Campus`, `Category`, `User`) backed by PostgreSQL.
6. The controller returns JSON (`{ events: [...] }`), and React renders the event cards.

---

## 3. Database Schema (11 App Tables + `session`)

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
| `session` | Express login sessions | Auto-created/managed by `connect-pg-simple` (connects with the same `DATABASE_URL`) |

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
- `server/src/db/seed.js` — Idempotent (`findOrCreate`) seed script populating 9 of the 11 tables (`visits` and `visitor_ips` start empty and fill as people visit) plus gallery images in `server/uploads/seed/` (real photos copied from `server/src/db/seed-images/`, credited in `CREDITS.md` there, and one generated SVG placeholder). Event dates are relative to the day the seed runs: past events use negative offsets, and upcoming published events start 9 or more days later
- `server/src/models/*.js` — Model definitions, Sequelize validations, indexes, and `index.js` associations
- `server/src/services/*.js` — Reusable Sequelize queries (no `req`/`res`)
- `server/src/utils/dbErrors.js` — Recognises Sequelize errors by name (unique → `409`, foreign key / `RESTRICT` → `400`/`409`, validation → `400`)
- `client/vite.config.js` — Dev proxy forwarding `/api` and `/uploads` to Express

---

## 5. Validation & Seed Safety
1. **Input validation (`express-validator`):** `server/src/middleware/validators/*.js` checks every value a user sends (lengths, emails, IDs, URLs, allowed roles/types/statuses) and normalizes optional empty strings (`emptyToNull`) before the controller runs. Each rule lives only here; the models have no `validate: {...}` rules repeating them.
2. **Database rules:** the models define the columns' `NOT NULL`, `UNIQUE` and foreign keys, so PostgreSQL itself refuses a missing value, a duplicate (e.g. email → `409`) or a link to a row that does not exist. `schema.sql` adds `CHECK` constraints for the allowed roles, post types and statuses (and visit count ≥ 0); the project database was built from it.
3. **Auto-sync safety:** Both `index.js` and `seed.js` call `await sequelize.sync()` (creates missing tables without `{ force: true }`, preserving existing rows). A table created only by `sync()` gets `NOT NULL`, `UNIQUE` and foreign keys, but not the `CHECK` constraints from `schema.sql`.

---

## 6. 60-Second Oral-Exam Summary
- **Backend owns truth & security; React is only the View layer** communicating through `/api/*` via Vite's same-origin proxy.
- **Separation is clean:** Routes handle URLs/middleware → Controllers handle HTTP → Services run Sequelize queries → Models enforce schemas/relations.
- **Database integrity is enforced twice** (at HTTP input via `express-validator` and inside Sequelize/PostgreSQL via model `validate` rules, `ON DELETE` rules, composite PKs, and `sequelize.sync()`).
