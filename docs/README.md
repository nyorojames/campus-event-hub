# Campus Event Hub — Feature Documentation

Welcome to the feature-by-feature documentation for **Campus Event Hub** (**Kampüs Etkinlik Merkezi**), built with **Express 5 + Sequelize ORM + PostgreSQL + React 19 (Vite 8) + Bootstrap (`react-bootstrap`)**.

For a short oral-exam quick-reference sheet (`Soru-Cevap`), see [`../QA_PREP.md`](../QA_PREP.md).

---

## Feature Guides

| # | Feature Area | What It Covers |
| --- | --- | --- |
| 01 | [Architecture & Database](01-architecture-and-database.md) | Express/React MVC layers, Vite proxy, Sequelize ORM & `sync()`, 11 tables + `session`, indexes, seed data |
| 02 | [Authentication & Sessions](02-authentication-and-sessions.md) | Registration, login, logout, `/api/me`, `bcrypt`, `connect-pg-simple` cookies, rate limiting |
| 03 | [Authorization, Roles & Ownership](03-authorization-roles-and-ownership.md) | Permission matrix, `requireLogin`, `requireRole`, `requireClubOwnership`, React `ProtectedRoute` |
| 04 | [CSRF Protection](04-csrf-protection.md) | Double-submit cookie pattern (`csrf-csrf`), `GET /api/csrf-token`, `apiFetch`, `403` JSON handling |
| 05 | [Slugify & Clean URLs](05-slugify-and-urls.md) | Turkish-safe ASCII slugification, collision suffixes (`-2`, `-3`), auto-slugs, unit tests |
| 06 | [Events, Announcements & Approval Flow](06-events-announcements-and-approval.md) | Unified `posts` table, `draft → pending → published / rejected`, Club Panel, Admin Queue, public feeds |
| 07 | [Clubs, Campuses & Categories](07-clubs-campuses-and-categories.md) | Static predefined campuses, Categories CRUD, Clubs CRUD, soft deactivation (`is_active`), club reps |
| 08 | [Image Gallery & File Uploads](08-image-gallery-and-uploads.md) | Photo albums, 4-layer `multer` + magic-byte upload security, UUID filenames, `/uploads/*` caching |
| 09 | [Saved Events (Bookmarks)](09-saved-events.md) | Composite PK `(user_id, post_id)`, save/unsave API, login return redirect, `/saved` page |
| 10 | [Visitor Counter, Online Users & Sitemap](10-visitor-counter-online-users-and-sitemap.md) | IP-based visitor counter (2-hour rule), live online count, footer counters, HTML `/sitemap` page |
| 11 | [Admin Pages, Localization & UI](11-admin-console-localization-and-ui.md) | Admin bar under the navbar, last-admin rule, Turkish-first `TR`/`EN` toggle |
| 12 | [Background Requests](12-background-requests.md) | Why the address bar does not change, the 5 parts of a request, every `apiFetch` call by page, Network tab, oral-exam Q&A |

---

## High-Level Architecture at a Glance

```text
Browser (http://localhost:5173)
  │  React 19 + React Router + Bootstrap UI + LanguageContext (TR / EN)
  │  apiFetch() adds credentials: 'include' + X-CSRF-Token on writes
  ▼
Vite Dev Proxy (client/vite.config.js)
  │  Forwards /api/* and /uploads/*
  ▼
Express 5 Server (http://localhost:3000 — server/src/index.js)
  │  helmet → express.json → cookieParser → sessionMiddleware → doubleCsrfProtection
  ├─ routes/*.js        (resource prefixes + auth/role/ownership/validation middleware)
  ├─ controllers/*.js   (HTTP status, JSON responses, bcrypt/session handling, dbErrors mapping)
  ├─ services/*.js      (Sequelize ORM queries)
  └─ models/*.js        (11 PostgreSQL table schemas, validations, and associations)
  ▼
PostgreSQL (campus_hub)
```

---

## Seeded Demo Credentials

Run `npm run seed` inside `server/` to populate 9 of the 11 tables idempotently (`visits` and `visitor_ips` start empty). Password for all demo accounts: **`Samsun2026!`**

| Role | Name | Email |
| --- | --- | --- |
| Admin (`admin`) | Dr. Ahmet Yılmaz | `admin@samsun.edu.tr` |
| Club Rep (`club_rep`) | Zeynep Kaya | `zeynep.kaya@samsun.edu.tr` |
| Student (`student`) | Burak Şahin | `burak.sahin@samsun.edu.tr` |
