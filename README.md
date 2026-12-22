# Campus Event Hub

Event-first, multi-campus hub for Samsun University (Express MVC + PostgreSQL + React/Bootstrap).

## Prerequisites

- Node.js (v24+) and npm
- PostgreSQL (running locally on port `5432`) with `psql` on `PATH`

## 1. Create and initialize the database

Open PowerShell and create the `campus_hub` database:

```powershell
psql -U postgres -c "CREATE DATABASE campus_hub;"
```

You do **not** need to apply `schema.sql` manually: Sequelize (`sequelize.sync()`) automatically creates any missing schema tables (`CREATE TABLE IF NOT EXISTS`) when you run `npm run seed` or start the backend (`npm run dev`). (`schema.sql` remains in the repo as reference SQL DDL, and `connect-pg-simple` auto-creates the `session` table on the first login/register.)

Verify that the 11 schema tables exist:

```powershell
psql -U postgres -d campus_hub -c "\dt"
```

## 2. Configure backend environment variables

Create `server/.env` (git-ignored — never commit this file) with your local PostgreSQL password and random secrets:

```env
PORT=3000
DATABASE_URL=postgres://postgres:<your_password>@localhost:5432/campus_hub
SESSION_SECRET=<your_random_session_secret>
CSRF_SECRET=<your_random_csrf_secret>
```

Run this Node command twice to generate separate random 64-character hex values for `SESSION_SECRET` and `CSRF_SECRET`:

```powershell
node -e "import('node:crypto').then(c => console.log(c.randomBytes(32).toString('hex')))"
```

## 3. Seed data, test, and start the backend (`server/`)

```powershell
cd server
npm install
npm run seed
npm test
npm run dev
```

`npm run seed` idempotently populates 9 of the 11 tables (`visits` and `visitor_ips` start empty and fill as people visit) (3 static predefined campuses, 5 categories, 6 clubs, 12 users, 6 club rep assignments, 23 events/announcements (past events plus upcoming ones 9+ days ahead, dated relative to the day you run the seed), 8 photo albums (11 real photos from `server/src/db/seed-images/` and 1 SVG placeholder; 3 albums are left empty for reps to upload into), and 6 saved events; no visit counts are seeded, so the footer counter shows only real visits). Demo login password for seeded accounts (`Samsun2026!`):
- Admin: `admin@samsun.edu.tr`
- Club Rep: `zeynep.kaya@samsun.edu.tr`
- Student: `burak.sahin@samsun.edu.tr`

Express runs at `http://localhost:3000` with endpoints:
- `GET /api/csrf-token` → sets signed `HttpOnly` CSRF cookie and returns `{ "csrfToken": "..." }` (required in `X-CSRF-Token` header on all `POST`/`PUT`/`PATCH`/`DELETE` requests)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/me`
- `GET /api/campuses`, `GET /api/categories`, `GET /api/clubs` (supports `?campus=<slug>`), `GET /api/clubs/:slug`
- `GET /api/events` (supports `?campus=<slug>&category=<slug>`), `GET /api/events/:slug`
- `GET /api/announcements` (supports `?campus=<slug>&category=<slug>&limit=<1..50>`), `GET /api/announcements/:slug`
- `GET /api/albums/:slug`, `GET /api/rep/albums`, `POST /api/albums`, `PATCH`/`DELETE /api/albums/:albumId`, `POST /api/albums/:albumId/photos` (`multipart/form-data`), `PATCH`/`DELETE /api/photos/:photoId`, and read-only `/uploads/*` static image serving
- `GET /api/visits/ping` (counts the visit once per IP every 2 hours, marks the browser online, returns `{ totalVisits, todayVisits, onlineUsers }` for the footer), `GET /api/sitemap` (JSON for the HTML `/sitemap` page)
- `GET /api/saved-events`, `POST /api/saved-events/:postId`, `DELETE /api/saved-events/:postId` (students only, login + CSRF required)
- `GET /api/rep/clubs`, `GET /api/rep/posts`, `POST /api/posts`, `PUT /api/posts/:postId`, `POST /api/posts/:postId/submit` (ownership-protected; unique Turkish-safe slugs)
- `GET /api/admin/pending-count`, `/api/admin/categories`, `/api/admin/clubs`, `GET /api/admin/users`, `PATCH /api/admin/users/:userId/role`, `POST /api/admin/clubs/:clubId/reps`, `DELETE /api/admin/clubs/:clubId/reps/:userId`, `GET /api/admin/posts` (pending posts), `POST /api/admin/posts/:postId/approve`, `POST /api/admin/posts/:postId/reject`

## 4. Start the frontend (`client/`)

In a second terminal:

```powershell
cd client
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api/*` and `/uploads/*` requests to `http://localhost:3000`. Open `http://localhost:5173` in your browser to see the app.

## Project structure (MVC)

- `server/src/db/` — Sequelize PostgreSQL instance (`sequelize.js`), idempotent seed script (`seed.js`) and its photos (`seed-images/`)
- `server/src/models/` — Sequelize table schemas, validations, and associations (`User.js`, `Campus.js`, `Category.js`, `Club.js`, `ClubRep.js`, `Post.js`, `Album.js`, `Photo.js`, `SavedEvent.js`, `Visit.js`, `VisitorIp.js`, and `index.js`)
- `server/src/services/` — Sequelize ORM data-access layer (`userService.js`, `clubRepService.js`, `campusService.js`, `categoryService.js`, `clubService.js`, `postService.js`, `albumService.js`, `statsService.js`, `sitemapService.js`, `savedEventService.js`)
- `server/src/controllers/` — Express request/response handlers (`authController.js`, `accessController.js`, `csrfController.js`, `campusController.js`, `categoryController.js`, `clubController.js`, `postController.js`, `albumController.js`, `statsController.js`, `sitemapController.js`, `savedEventController.js`, `userController.js`)
- `server/src/routes/` — resource-mounted Express routers (`authRoutes.js`, `campusRoutes.js`, `categoryRoutes.js`, `clubRoutes.js`, `eventRoutes.js`, `announcementRoutes.js`, `postRoutes.js`, `albumRoutes.js`, `photoRoutes.js`, `savedEventRoutes.js`, `repRoutes.js`, `adminRoutes.js`, `csrfRoutes.js`, `visitRoutes.js`, `sitemapRoutes.js`)
- `server/src/middleware/` — session store (`session.js`), role/ownership guards (`authMiddleware.js`), CSRF protection (`csrfMiddleware.js`), auth rate limiting (`rateLimitMiddleware.js`), safe photo upload handler (`uploadMiddleware.js`), and `express-validator` rules (`validators/common.js` with `handleValidationErrors` and `idParamRule`, then `authValidator.js`, `categoryValidator.js`, `clubValidator.js`, `postValidator.js`, `albumValidator.js`, `userValidator.js`)
- `server/src/utils/` — server utilities (`slugify.js` with Turkish-safe auto-slug generation for categories, clubs, posts, and albums, `dbErrors.js`)
- `server/test/` — Node built-in unit tests (`slugify.test.js`)
- `client/src/i18n/` — bilingual Turkish-default localization (`translations.js` dictionary, `LanguageContext.jsx` persisted `TR` / `EN` short-code context)
- `client/src/views/` — React page views (`HomeView.jsx`, `EventDetailView.jsx`, `AnnouncementsView.jsx`, `AnnouncementDetailView.jsx`, `ClubsView.jsx`, `ClubDetailView.jsx`, `AlbumDetailView.jsx`, `SavedEventsView.jsx`, `LoginView.jsx`, `RegisterView.jsx`, `RepPanelView.jsx`, `AdminView.jsx`, `SitemapView.jsx`)
- `client/src/partials/` — shared layout components (`Navbar.jsx`, `AdminBar.jsx` for admins, `Footer.jsx`)
- `client/src/components/` — reusable React components (`ProtectedRoute.jsx`, `EventCard.jsx`, `AnnouncementCard.jsx`, `ClubSocialLinks.jsx`, `FilterBar.jsx`, `SaveEventButton.jsx`, `admin/CategoryManager.jsx`, `admin/ClubsManager.jsx`, `admin/ApprovalQueue.jsx`, `admin/UsersManager.jsx`, `rep/CreatePostForm.jsx`, `rep/RepPostsList.jsx`, `rep/AlbumManager.jsx`)
- `client/src/styles/` — lightweight CSS enhancements layered on Bootstrap (`app.css`)
- `client/src/utils/` — client helpers (`api.js` CSRF-aware `apiFetch` wrapper and its short form `apiJson`, `format.js` shared date/text/status helpers, `campusBadge.js` shared campus badge mapping, `useSiteStats.js` visitor ping)
- `docs/` — per-feature documentation (`docs/README.md` and `docs/01`–`12` feature guides covering architecture, auth, CSRF, slugify, approval workflow, gallery uploads, saved events, analytics/sitemap, Admin/UI, and every background request)
- `schema.sql`, `ER_DIAGRAM.md` — PostgreSQL schema and entity-relationship diagram
- `QA_PREP.md` — oral-exam quick reference
