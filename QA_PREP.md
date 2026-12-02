# QA Prep — Campus Event Hub

Comprehensive oral-exam study guide for **Campus Event Hub** (Express + PostgreSQL + React/Bootstrap).
Re-read and put answers into your own words as we finish each day. Sections for features not built yet are marked *(To be completed on Day X)* so this guide always matches what is actually in the codebase.

---

## 1. Project Architecture, MVC & Request Flow (Days 1–8)

### High-level split: Express vs. React
- **Express (`server/`) owns all security, data, and server-rendered/special routes:** database queries, sessions, roles, club ownership checks, CSRF validation, Turkish-safe slugs, visitor/online counters, image upload checks, and `/sitemap.xml`.
- **React (`client/`) is only the UI (the View layer):** displays data from `/api/*`, navigates between views via `react-router-dom`, and sends user actions to Express. Hiding a button in React is for UX only, never security.

### End-to-end request flow (`GET /api/health`)
1. **Browser → Vite (`http://localhost:5173`):** When `HomeView` mounts in `client/src/views/HomeView.jsx`, `useEffect` calls `fetch('/api/health', { credentials: 'include' })` (a relative URL on port `5173`).
2. **Vite proxy → Express (`http://localhost:3000`):** `client/vite.config.js` configures `server.proxy: { '/api': 'http://localhost:3000' }`, forwarding `/api/health` to Express without stripping `/api`.
3. **Express MVC pipeline (`server/src/`):**
   - `index.js` mounts security/session/CSRF middleware (`helmet()`, `express.json()`, `cookieParser()`, `sessionMiddleware`, `touchSessionActivity`, `doubleCsrfProtection`) and mounts each router on its dedicated resource prefix (including `/api/health` → `routes/healthRoutes.js`, with `csrfErrorHandler` mounted after all routes for failed write tokens).
   - `routes/healthRoutes.js` maps `GET /` (mounted at `/api/health`) to `checkHealth` in `controllers/healthController.js`.
   - `controllers/healthController.js` calls `getDatabaseTime()` in `services/healthService.js`, which queries `SELECT NOW() AS now` via Sequelize in `server/src/db/sequelize.js`.
4. **PostgreSQL → Express → Vite → Browser:** PostgreSQL returns the timestamp, the controller sends `200` JSON (`{ ok: true, time: "..." }`), Vite hands it back to the browser, and `HomeView` renders it cleanly.

### MVC Architecture & Routing (likely oral-exam questions)

- **How is the project organized in MVC?**
  - **Backend (`server/src/`):**
    - **`models/` (`User.js`, `Campus.js`, `Category.js`, `Club.js`, `ClubRep.js`, `Post.js`, `Album.js`, `Photo.js`, `SavedEvent.js`, `Visit.js`, and `index.js`):** Sequelize table schemas, column constraints, model-level validations, and `hasMany` / `belongsTo` / `belongsToMany` associations.
    - **`services/` (`healthService.js`, `userService.js`, `clubRepService.js`, `adminService.js`, `campusService.js`, `categoryService.js`, `clubService.js`, `postService.js`, `albumService.js`, `statsService.js`, `sitemapService.js`, `savedEventService.js`):** data-access queries, formatting, and transactions built with Sequelize ORM—no knowledge of HTTP `req`/`res`.
    - **`controllers/` (`healthController.js`, `authController.js`, `accessController.js`, `csrfController.js`, `campusController.js`, `categoryController.js`, `clubController.js`, `postController.js`, `albumController.js`, `statsController.js`, `sitemapController.js`, `savedEventController.js`, `userController.js`):** coordinates HTTP requests, calls services, handles `bcrypt` hashing and session updates, maps Sequelize errors via `dbErrors.js`, and sends HTTP status codes/JSON—no raw SQL.
    - **`routes/` (`healthRoutes.js`, `authRoutes.js`, `campusRoutes.js`, `categoryRoutes.js`, `clubRoutes.js`, `eventRoutes.js`, `announcementRoutes.js`, `postRoutes.js`, `albumRoutes.js`, `photoRoutes.js`, `savedEventRoutes.js`, `repRoutes.js`, `adminRoutes.js`, `csrfRoutes.js`, `visitRoutes.js`, `sitemapRoutes.js`):** thin resource-mounted routers (`router.use(requireLogin, requireRole('admin'))` in `adminRoutes.js`, etc.)—no business logic or SQL.
    - **`middleware/` (`session.js`, `authMiddleware.js`, `csrfMiddleware.js`, `uploadMiddleware.js`, `visitMiddleware.js`, `validators/*.js`):** shared request pipeline checks (session loading, CSRF validation, authentication/role/ownership enforcement, safe memory uploads, and `express-validator` rules before controllers run).
    - **`db/` (`sequelize.js`, `pool.js`, `seed.js`):** Sequelize PostgreSQL instance, `pool.js` (used exclusively by `connect-pg-simple` for sessions), and idempotent Sequelize seed script.
    - **`utils/` (`slugify.js`, `dbErrors.js`):** pure server helpers for Turkish-safe URL slug generation and normalizing Sequelize/`pg` validation, unique (`23505`), and restrict/FK (`23001`/`23503`) errors.
    - **`test/` (`slugify.test.js`):** Node built-in unit tests (`npm test` → `node --test`).
  - **Frontend (`client/src/` — the View layer):**
    - **`views/` (`HomeView.jsx`, `EventDetailView.jsx`, `AnnouncementsView.jsx`, `AnnouncementDetailView.jsx`, `ClubsView.jsx`, `ClubDetailView.jsx`, `AlbumDetailView.jsx`, `SavedEventsView.jsx`, `LoginView.jsx`, `RegisterView.jsx`, `RepPanelView.jsx`, `AdminView.jsx`):** one component per page/route.
    - **`partials/` (`Navbar.jsx`, `Footer.jsx`):** shared layout chrome reused across public routes in `App.jsx` (`/admin` switches to the dedicated dark-sidebar Admin Console layout).
    - **`components/` (`ProtectedRoute.jsx`, `SaveEventButton.jsx`, `admin/StructureManager.jsx`, `admin/ClubsManager.jsx`, `admin/ApprovalQueue.jsx`, `admin/UsersManager.jsx`, `rep/CreatePostForm.jsx`, `rep/RepPostsList.jsx`, `rep/AlbumManager.jsx`):** reusable route-guard, bookmark button, admin tabs, and club-panel components.
    - **`utils/` (`api.js`, `campusBadge.js`):** CSRF-aware `apiFetch()` helper, `clearCsrfToken()`, and shared campus badge helper.
  - **Example 5-step trace (`POST /api/auth/register`):**
    `server/src/index.js` (`helmet()` + `express.json()` + `cookieParser()` + `sessionMiddleware` + `doubleCsrfProtection` + `/api/auth`) → `routes/authRoutes.js` (`POST /register`) → `middleware/validators/authValidator.js` (`registerRules` + `handleValidationErrors`) → `controllers/authController.js` (`register`) → `services/userService.js` (`createUser` via `User.create(...)`) → `models/User.js` → `db/sequelize.js` → PostgreSQL.

- **Why React instead of EJS templates (and why not mix both)?**
  Express requires Node.js on the backend, while React and EJS both perform the exact same **V (View)** job: EJS renders HTML templates on the server (`views/*.ejs`, `views/partials/*.ejs`), whereas React renders UI components in the browser from JSON APIs (`client/src/views/*.jsx`, `client/src/partials/*.jsx`). Mixing both would maintain two separate navbars and rendering engines, so we keep Express focused on Models, Services, Controllers, Routes, and Middleware while React owns the View layer.

- **Why do backend routes start with `/api` instead of `/auth` directly?**
  1. **Avoids route collisions with React:** React owns browser page URLs like `/login`, `/clubs`, `/announcements`, and `/admin`. Prefixing every JSON endpoint with `/api` (`/api/auth/login`, `/api/me`, `/api/health`) cleanly separates HTML page routes from backend JSON routes.
  2. **Single Vite proxy rule:** `client/vite.config.js` only needs one proxy entry (`'/api': 'http://localhost:3000'`) instead of duplicating rules for `/auth`, `/me`, `/clubs`, `/events`, and `/admin`.

### Resource-mounted routers (`server/src/index.js`)
- Instead of mounting every router at `/api` and repeating prefixes inside route files, `server/src/index.js` mounts each router cleanly on its dedicated resource prefix: `/api/auth`, `/api/campuses`, `/api/categories`, `/api/clubs`, `/api/events`, `/api/announcements`, `/api/posts`, `/api/albums`, `/api/photos`, `/api/saved-events`, `/api/rep`, `/api/admin`, `/api/health`, `/api/csrf-token`, `/api/visits`, and `/sitemap.xml` (plus `app.get('/api/me', me)`).
- Administrative routes are grouped under `server/src/routes/adminRoutes.js`, where `router.use(requireLogin, requireRole('admin'))` enforces admin access centrally before dispatching to overview, stats, approval queue, users, campuses, categories, and clubs endpoints.

### Sequelize ORM, Model Validations & Auto-Table Creation (`sequelize.sync()`)
- **Clean separation between `server/src/models/` and `server/src/services/` (`routes/` → `controllers/` → `services/` → `models/` → PostgreSQL):**
  - `server/src/models/` (`User.js`, `Campus.js`, `Category.js`, `Club.js`, `ClubRep.js`, `Post.js`, `Album.js`, `Photo.js`, `SavedEvent.js`, `Visit.js`, and `index.js`) defines the 10 **Sequelize schemas, constraints, model-level validations, and `hasMany` / `belongsTo` / `belongsToMany` associations**.
  - `server/src/services/` (`userService.js`, `clubService.js`, `postService.js`, etc.) keeps application-specific queries, field formatting, and transactions isolated from HTTP controllers, avoiding any confusion between ORM model definitions and data-access services.
- **Automatic table creation (`await sequelize.sync()`):** Both `server/src/index.js` (before `app.listen(...)`) and `server/src/db/seed.js` run `await sequelize.authenticate()` and `await sequelize.sync()`. Sequelize runs `CREATE TABLE IF NOT EXISTS` for all 10 models on startup so a fresh PostgreSQL database gets every table automatically—without passing `{ force: true }`, which would drop existing rows.
- **Why is `server/src/db/pool.js` still present?** `connect-pg-simple` manages the Express `session` table directly via `pg.Pool`, so `server/src/middleware/session.js` is the only file that still imports `pool.js`.
- **Two-layer validation + `server/src/utils/dbErrors.js`:**
  1. **HTTP boundary (`express-validator`):** checks request payloads, sanitizes empty strings (`emptyToNull`), and returns `400` before controllers run.
  2. **ORM layer (Sequelize validators):** enforces rules (`isEmail`, `isIn`, `isUrl`, `len`, `is`, `min`) at the model level so even internal service calls or seed scripts cannot persist invalid records. `dbErrors.js` normalizes Sequelize errors (`SequelizeValidationError` → `400`, `SequelizeUniqueConstraintError` / `23505` → `409`, `SequelizeForeignKeyConstraintError` / `23503` / `23001` → `400` or `409`).

### Key Day 1–2 implementation choices (likely oral-exam follow-ups)
- **Why proxy `/api` through Vite instead of calling `http://localhost:3000` directly from React?**
  To the browser, every request goes to `http://localhost:5173` (same origin). That avoids CORS errors during development and ensures cookie sessions (Day 3) and CSRF tokens (Day 5) behave cleanly as same-origin requests.
- **Why `"type": "module"` and `node --watch src/index.js` in `server/package.json`?**
  `"type": "module"` enables standard ES module `import` / `export` syntax instead of legacy `require()`. `node --watch` uses Node's built-in file watcher to restart Express on save without installing `nodemon`.
- **Why connection pooling (`Sequelize` + `pg.Pool`) instead of opening a new client per request?**
  Opening a fresh TCP connection + Postgres authentication on every HTTP request is slow. Sequelize manages a shared PostgreSQL connection pool automatically for all application queries (and `pool.js` provides a single shared pool for `connect-pg-simple` sessions).
- **Why `server/.env` and `.gitignore`?**
  Secrets (`DATABASE_URL`, `SESSION_SECRET`, `CSRF_SECRET`) never belong in Git history. Root `.gitignore` ignores `.env`, `node_modules/`, and `server/uploads/` at any folder depth. `import 'dotenv/config'` reads `server/.env` into `process.env` at startup.
- **Why `as={Link}` on Bootstrap `<Nav.Link>` (`client/src/partials/Navbar.jsx`) and `cancelled` inside `useEffect` (`client/src/views/HomeView.jsx`)?**
  `as={Link}` renders a React Router `<Link>` instead of `<a href>` so switching tabs updates the view in JavaScript without reloading the whole page. The `cancelled` cleanup flag prevents calling `setState` if the user navigates away (or React `StrictMode` remounts in dev) before `fetch` finishes.
- **Why check `if (!res.ok)` after `fetch('/api/health')`?**
  `fetch` only throws on network failures, *not* on HTTP `400`/`500` responses. Checking `res.ok` ensures an Express `500` error is caught and displayed in the red error `<Alert>`.

---

## 2. Database Schema, ER Relationships & Seed Script (`schema.sql`, `ER_DIAGRAM.md`, `seed.js`)

See `schema.sql` for the exact DDL and `ER_DIAGRAM.md` for the visual ER diagram.

### Table creation order
Parent tables with no foreign keys (`users`, `campuses`, `categories`) come first so child tables (`clubs`, `club_reps`, `posts`, `albums`, `photos`, `saved_events`) can legally `REFERENCES` them.

### Key schema design decisions
- **Database-level `CHECK` constraints:**
  - `users.role`: `DEFAULT 'student' CHECK (role IN ('student', 'club_rep', 'admin'))` (least privilege by default; DB refuses invalid roles even if backend code has a bug).
  - `posts.type`: `CHECK (type IN ('event', 'announcement'))`.
  - `posts.status`: `DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'published', 'rejected'))`.
  - `visits.count`: `CHECK (count >= 0)`.
- **Why a separate `club_reps` table?**
  The relationship between `users` and `clubs` is **many-to-many**: one club can have multiple reps, and one student can represent multiple clubs. Putting `club_id` on `users` or `rep_id` on `clubs` would only allow 1-to-many. Its composite primary key `PRIMARY KEY (user_id, club_id)` prevents duplicate assignments.
- **Why `clubs.is_active` (soft deactivation) and our `ON DELETE` rules?**
  - **`ON DELETE RESTRICT`** (`campuses` → `clubs`/`posts`, `clubs` → `posts`/`albums`, `users` → `posts.author_id`): blocks accidentally deleting a campus, club, or author that owns historical content. When a club stops operating, admins set `is_active = FALSE` so past events and photo albums remain intact.
  - **`ON DELETE CASCADE`** (`club_reps`, `saved_events`, `photos` inside an `album`): link/child rows have no meaning without their parent, so Postgres cleans them up automatically.
  - **`ON DELETE SET NULL`** (`posts.category_id`, `posts.reviewed_by`, `albums.post_id`): optional references stay safe if a category, reviewer account, or linked event is removed.
- **Why composite primary key `(user_id, post_id)` on `saved_events`?**
  Guarantees at the database level that a user cannot save the same event twice (and allows Day 12 to use `INSERT ... ON CONFLICT DO NOTHING`).
- **Why store file paths (`clubs.logo_path`, `photos.path`) instead of image bytes in PostgreSQL?**
  Storing raw images as binary blobs bloats the database and slows queries/backups. Uploaded files will live on disk in `server/uploads/` (git-ignored), while PostgreSQL stores only the relative path string.
- **Why is `session` not in `schema.sql`?**
  `connect-pg-simple` creates and manages the `session` table automatically (`sid`, `sess`, `expire`, and index `IDX_session_expire`) starting on Day 3.

### Seed script design (`server/src/db/seed.js`)
- **Auto-sync on startup (`sequelize.sync()`):** Runs `await sequelize.authenticate()` and `await sequelize.sync()` before inserting rows, so running `npm run seed` against a brand-new empty PostgreSQL database creates all 10 tables automatically.
- **Parameterized & validated ORM writes (`findOrCreate`):** Uses Sequelize `Campus.findOrCreate`, `Category.findOrCreate`, and `Club.findOrCreate` keyed by `slug`, keeping values parameterized, enforcing model validations, and handling Turkish UTF-8 characters (`Ballıca Kampüsü`, `Kültür & Sanat`) cleanly.
- **Idempotency:** Running `npm run seed` multiple times never crashes or creates duplicate campuses, categories, or clubs.
- **Dynamic `campus_id` lookup (`Map` by `slug`):** Resolves each seeded campus's generated `id` in memory instead of hardcoding IDs `1, 2, 3`, so the script stays correct even if `SERIAL` IDs shift.
- **`await sequelize.close()` in `finally`:** Closes idle PostgreSQL sockets whether seeding succeeds or fails so Node exits cleanly instead of hanging.

---

## 3. Sessions & Authentication Mechanics (Day 3 Implemented)

### Why use an `HttpOnly` session cookie instead of browser `localStorage` / `sessionStorage`?
- **XSS protection:** Anything stored in `localStorage` or `sessionStorage` can be read by any JavaScript running on the page (`localStorage.getItem(...)`). If an XSS bug ever happens, tokens in browser storage can be stolen immediately. An **`HttpOnly` cookie** cannot be read by browser JavaScript (`document.cookie` hides it).
- **Server-side control & instant revocation:** The browser only receives a random, signed **session ID** (`connect.sid`, like a coat-check ticket). Real session data (`userId`) stays on the server. When a user logs out—or an admin changes their role or disables them—deleting the session row immediately invalidates the cookie.
- **Matches the CSRF rubric requirement:** CSRF attacks exploit the fact that browsers automatically attach cookies to requests. `localStorage` tokens are not sent automatically by the browser, so using cookie sessions is what makes Day 5's **CSRF token protection** genuinely necessary rather than decorative.

### Why store sessions in PostgreSQL (`connect-pg-simple`) instead of Express's default RAM (`MemoryStore`)?
- **Survives server restarts:** RAM is wiped every time Express restarts (including every save with `node --watch`), logging everyone out. PostgreSQL keeps sessions alive across restarts.
- **Production-safe & no memory leaks:** Express's built-in `MemoryStore` leaks memory and fails across multiple server instances; PostgreSQL handles expiry and pruning cleanly.
- **Powers the "Online user count" rubric item (Day 12):** Because every active session is a row in the PostgreSQL `session` table, Express can query how many sessions were active in the last 5 minutes with plain SQL—something impossible if auth lived only in browser `localStorage`.

### What do `regenerateSession`, `saveSession`, and `destroySession` in `server/src/controllers/authController.js` do, and why wrap them in `new Promise(...)`?
- **`regenerateSession(req)` (`req.session.regenerate`):** discards any pre-existing session ID and issues a brand-new `connect.sid` on register/login. This prevents **session fixation** (an attacker tricking a user on a shared browser into logging in with a known session cookie).
- **`saveSession(req)` (`req.session.save`):** forces `express-session` to flush `req.session.userId` to PostgreSQL *before* Express sends the HTTP response, preventing race conditions where a quick follow-up `GET /api/me` hits Postgres before the row is written.
- **`destroySession(req)` (`req.session.destroy`):** deletes the session row from PostgreSQL on `POST /api/auth/logout` (paired with `res.clearCookie('connect.sid', cookieClearOptions)` so the browser removes the cookie too).
- **Why wrap them in `new Promise(...)`?** `express-session` uses older Node callbacks instead of Promises, so you cannot write `await req.session.save()` directly. Wrapping `(err) => (err ? reject(err) : resolve())` converts callbacks into Promises so `register`, `login`, `logout`, and `me` can use clean `async/await` with one `try/catch`.

### Why is there a `GET /api/me` route?
When a logged-in user refreshes the page (`F5`), React's in-memory state (`useState`) resets, and React's JavaScript cannot read the `HttpOnly` `connect.sid` cookie to check who is logged in. Calling `GET /api/me` sends the cookie automatically to Express, which checks `req.session.userId`, queries fresh `{ id, name, email, role }` from `users` (so role changes apply immediately), and returns `{ user }` or `{ user: null }`.

### Why did the `session` table appear only after the first register/login?
`connect-pg-simple` (`v10`) creates the `session` table (`createTableIfMissing: true`) **lazily** on the very first store read or write (`get`/`set`). Because `server/src/middleware/session.js` sets `saveUninitialized: false`, anonymous requests like `GET /api/health` never create an empty session—and the `session` table is automatically created the moment the first user registers or logs in.

### How does "Remember Me" work securely?
*(Implemented in `client/src/views/LoginView.jsx`, `server/src/middleware/validators/authValidator.js`, and `server/src/controllers/authController.js`.)*
- We **never** store a password or raw credentials in a browser cookie.
- Instead, `rememberMe` (checked by default in `LoginView.jsx`) controls the expiration of the existing `HttpOnly` `connect.sid` session cookie inside `authController.login`:
  - **Checked (`rememberMe: true`):** sets `req.session.cookie.maxAge = 30 days`, sending a **persistent `HttpOnly` cookie** that survives closing and reopening the browser (and `connect-pg-simple` sets `session.expire` 30 days ahead in PostgreSQL).
  - **Unchecked (`rememberMe: false`):** sets `req.session.cookie.expires = false`, sending a **browser-session cookie** that survives page refreshes (`F5`) and clears automatically when the browser closes.

---

## 4. Roles, Ownership & Route Guards (Day 4 Implemented)

### `401 Unauthorized` vs. `403 Forbidden`
- **`401 Unauthorized` ("Who are you?"):** visitor is not logged in (no valid `req.session.userId`, or user account no longer exists in `users`).
- **`403 Forbidden` ("I know who you are, and you aren't allowed"):** user *is* logged in, but their `role` or `club_reps` membership does not permit that action.

### How `authMiddleware.js` and `clubRepService.js` enforce permissions
- **`requireLogin` (`server/src/middleware/authMiddleware.js`):** checks `req.session?.userId`, loads fresh `{ id, name, email, role }` from PostgreSQL via `findUserById`, destroys stale sessions if the user was deleted, and attaches `req.user` before calling `next()`. Always runs **first** in protected route chains.
- **`requireRole(...allowedRoles)`:** a **higher-order function** (returns an Express `(req, res, next)` closure remembering `allowedRoles`, e.g., `requireRole('club_rep', 'admin')`). Must run after `requireLogin`.
- **`requireClubOwnership(resolveClubId)`:**
  1. Rejects regular `'student'` users immediately (`403`) *before* querying `posts` or `albums` (prevents probing private IDs).
  2. Resolves the target `clubId` (`getClubIdFromParam`, `getClubIdFromBody`, `getClubIdFromPostParam`, or `getClubIdFromAlbumParam`), returning `400`/`404` for invalid or missing IDs.
  3. **Never trusts `req.body.clubId` when editing an existing post:** `getClubIdFromPostParam` queries `posts.club_id` directly in PostgreSQL (`findPostClubId`) so Rep A cannot spoof Club A's ID while editing Club B's `postId`.
  4. Lets `'admin'` straight through; for `'club_rep'`, checks `club_reps` via `isClubRep(req.user.id, resolved.clubId)` and returns `403` (`You can only manage your own club`) if not linked.

### Small implementation details worth knowing
- **Why `COUNT(*)::int` in `server/src/services/adminService.js`?** PostgreSQL's `COUNT(*)` returns a 64-bit `bigint`, which the `pg` driver converts to a JS string (`"3"`) to avoid precision loss. `::int` casts it into a JSON number (`3`).
- **Why does `client/src/components/ProtectedRoute.jsx` check `if (authLoading)` first?** When refreshing `/admin`, `user` is `null` briefly until `GET /api/me` answers. Waiting for `authLoading` shows a spinner instead of falsely kicking a logged-in admin back to `/login`.

---

## 5. CSRF Protection & Security Headers (Day 5 Implemented)

### Signed Double-Submit Cookie Pattern (`csrf-csrf` v4 + `cookie-parser` + `helmet`)
- **`GET /api/csrf-token` (`server/src/routes/csrfRoutes.js` → `csrfController.js`):** calls `generateCsrfToken(req, res)`, which sets a signed `HttpOnly`, `SameSite=Lax` cookie (`campus-hub.x-csrf-token` in dev, `__Host-campus-hub.x-csrf-token` in production) containing `<hmac>.<randomHex>` and returns `{ csrfToken }` in JSON.
- **`doubleCsrfProtection` (`server/src/middleware/csrfMiddleware.js`):** mounted on `/api` in `server/src/index.js`. Read-only methods (`GET`, `HEAD`, `OPTIONS`) pass through; every write request (`POST`, `PUT`, `PATCH`, `DELETE`) must send `X-CSRF-Token` matching both the `HttpOnly` cookie and the server's HMAC-SHA256 signature (`CSRF_SECRET` + session identifier).
- **`helmet()` (`server/src/index.js`):** adds defensive HTTP response headers such as `X-Content-Type-Options: nosniff` and `X-Frame-Options: SAMEORIGIN` before routes run.

### Why we made these Day 5 implementation choices
- **Why omit `__Host-` in development?** Browsers reject any cookie named `__Host-*` unless `Secure: true` over HTTPS. Over `http://localhost`, using `campus-hub.x-csrf-token` in dev and `__Host-campus-hub.x-csrf-token` when `NODE_ENV === 'production'` keeps both environments working cleanly.
- **Why `getSessionIdentifier` uses `req.session?.userId ? req.session.id : 'anonymous'`?** Because `session.js` uses `saveUninitialized: false`, logged-out visitors on `/login` or `/register` do not have a persisted `connect.sid` yet. Returning `'anonymous'` keeps login and register CSRF-protected without inserting empty rows into Postgres's `session` table, while logged-in requests bind the HMAC to their exact persisted `req.session.id`.
- **Why clear CSRF state on login, register, and logout?** Switching between `'anonymous'` and a persisted `req.session.id` changes the HMAC input, invalidating the old token. `authController.js` calls `clearCsrfCookie(res)` and React calls `clearCsrfToken()` so the very next write fetches a fresh token matching the new session state.
- **Why `client/src/utils/api.js` caches in memory & wraps `new Headers(...)`:** Storing `cachedCsrfToken` in a JS module variable avoids `localStorage`, and copying `options.headers` without hardcoding `Content-Type: application/json` keeps Day 11 `FormData` file uploads working.
- **Why middleware order in `server/src/index.js` matters:** `cookieParser()` must populate `req.cookies` and `sessionMiddleware` must load `req.session` *before* `csrfRoutes` and `doubleCsrfProtection`; `csrfErrorHandler(err, req, res, next)` must be mounted *after* all routes with all 4 parameters so Express treats it as an error handler and returns clean JSON `403 { error: 'Invalid or missing CSRF token' }` instead of an HTML stack trace.

---

## 6. Campuses, Clubs, Post Workflow, Public Site, Gallery, Analytics & Admin Console (Days 6–13 Implemented)

### Soft deactivation vs. `ON DELETE RESTRICT` (`23001` / `23503`)
- **Clubs toggle (`PATCH /api/admin/clubs/:id/status`):** Admins can set `is_active = FALSE` instead of deleting a club. Public `GET /api/clubs` filters `is_active: true`, hiding deactivated clubs from the public directory while preserving all historical posts and photo albums.
- **Friendly `409 Conflict` on restricted deletes:** Because `campuses` → `clubs`/`posts` and `clubs` → `posts`/`albums` use `ON DELETE RESTRICT` in `schema.sql` and Sequelize associations, trying to delete a campus or club with existing child rows triggers PostgreSQL SQLSTATE `23001`/`23503` (wrapped by Sequelize as `SequelizeForeignKeyConstraintError`). `campusController.removeCampus` and `clubController.removeClub` check `isRestrictViolation(err)` from `server/src/utils/dbErrors.js` and return a clear `409` JSON error instead of a `500` crash.

### Atomic rep assignment (`server/src/services/clubService.js`)
- **`assignRepToClub({ clubId, userId })`:** Uses Sequelize's managed `sequelize.transaction(async (transaction) => ...)` so commit/rollback is automatic. It verifies the club and user exist (`404`), inserts into `ClubRep` (`409` if already assigned or on `isUniqueViolation`), and promotes `'student'` → `'club_rep'` inside the same transaction so the user immediately gains access to `/rep` (never downgrading an `'admin'`).
- **`removeRepFromClub({ clubId, userId })`:** Destroys the `ClubRep` row inside a transaction, counts the user's remaining clubs via `ClubRep.count`, and demotes `'club_rep'` back to `'student'` only when `remaining === 0` (admins remain admins).

### Safe external social links
- `clubValidator.js` runs `emptyToNull` first (so blank URL fields save as `NULL`) and checks non-empty `instagramUrl` / `whatsappUrl` values with `isURL({ protocols: ['http', 'https'], require_protocol: true })`, blocking `javascript:` XSS links with `400`.
- `ClubsView.jsx` renders external Instagram/WhatsApp links with `target="_blank" rel="noopener noreferrer"` and club-specific `.visually-hidden` context so screen readers can distinguish each card's links.

### Post creation security (`POST /api/posts`)
- **Middleware pipeline (`postRoutes.js`):** `doubleCsrfProtection` → `requireLogin` → `requireClubOwnership(getClubIdFromBody)` → `createPostRules` → `handleValidationErrors` → `addPost`.
- **Ownership & server-controlled fields (`postController.js`):** `authorId` always comes from `req.user.id` and `clubId` from `req.clubId` (verified against `club_reps`). Clients cannot spoof another user's `authorId`.
- **No self-publishing & clean event vs. announcement split (`postValidator.js`):** `status` defaults to `'pending'` and only allows `'pending'` or `'draft'` (`status: 'published'` returns `400`). For `'event'`, `campusId`, `startsAt`, and `venue` are required; for `'announcement'`, `campusId`/`categoryId` are optional and `startsAt`/`venue` are stripped to `null`. A 3-attempt retry loop handles rare concurrent `23505` slug collisions.

### Post Approval Workflow (Day 8)
- **Club-scoped rep listing, editing & submission (`postRoutes.js` → `postController.js` → `postService.js`):**
  - `GET /api/rep/posts` runs `requireLogin` → `requireRole('club_rep', 'admin')` and joins `club_reps` in SQL so reps only see posts belonging to clubs they manage (`admin` sees all).
  - `PUT /api/posts/:postId` and `POST /api/posts/:postId/submit` enforce `requireClubOwnership(getClubIdFromPostParam)`, resolving `club_id` directly from PostgreSQL (never trusting `req.body.clubId`). `/submit` only transitions `WHERE id = $1 AND status IN ('draft', 'rejected')` (`409` otherwise).
- **Admin-only queue, approve & reject:**
  - `GET /api/admin/posts?status=` (`requireLogin` → `requireRole('admin')`) returns a FIFO queue (`ORDER BY p.created_at ASC`) when `status=pending`.
  - `POST /api/admin/posts/:postId/approve` and `POST /api/admin/posts/:postId/reject` (requiring `reason`, 5–500 chars) enforce `WHERE id = $1 AND status = 'pending'` in SQL so drafts or already-published posts cannot bypass pending review (`409`).
- **Editing a `published` post returns it to `pending`:** Inside `postController.editPost`, if `existing.status === 'published'`, Express forces `status = 'pending'` and clears `reviewed_by` and `rejection_reason` so live public content cannot be altered without admin re-review, while `club_id`, `author_id`, and `slug` stay unchanged so existing links never break.
- **Local datetime editing (`toDateTimeLocalValue` in `CreatePostForm.jsx`):** Formats PostgreSQL's UTC `starts_at` timestamp using local `getFullYear()`/`getHours()`/`getMinutes()` helpers instead of `.toISOString().slice(0, 16)`, preventing UTC+3 event times from shifting backward by 3 hours when opened in `<input type="datetime-local">`.

### Public Homepage & Event Detail Pages (Day 9)
- **SQL behind `GET /api/events` (`findUpcomingPublishedEvents` in `server/src/services/postService.js`):** Queries `posts p` joined with `clubs c`, `LEFT JOIN campuses ca`, and `LEFT JOIN categories cat`, enforcing `p.type = 'event'`, `p.status = 'published'`, `c.is_active = TRUE`, and `p.starts_at >= NOW()`. Optional `?campus=<slug>` and `?category=<slug>` append parameterized `ca.slug = $n` / `cat.slug = $n` clauses, sorted `ORDER BY p.starts_at ASC, p.id ASC`.
- **Why query by `slug` instead of numeric `id` (`GET /api/events/:slug` → `findPublishedEventBySlug`):** Slugs create readable, shareable URLs without exposing sequential primary keys, and the SQL query enforces `p.type = 'event'`, `p.status = 'published'`, and `c.is_active = TRUE` (returning `404` for drafts, pending posts, or deactivated clubs). It omits `starts_at >= NOW()` so older shared published links continue working (`EventDetailView.jsx` displays a `Past event` badge).
- **URL-synced filters & shared badge helper (`HomeView.jsx`, `EventDetailView.jsx`, `campusBadge.js`):** Storing `?campus=` and `?category=` via React Router's `useSearchParams()` preserves filters across page reloads and Back/Forward navigation, while `client/src/utils/campusBadge.js` centralizes campus badge styling across `HomeView.jsx`, `ClubsView.jsx`, and `EventDetailView.jsx`.

### Public Announcements & Club Detail Pages (Day 10)
- **Shared `PUBLIC_POST_SELECT` for events & announcements (`server/src/services/postService.js`):** Both `GET /api/events` and `GET /api/announcements` reuse `PUBLIC_POST_SELECT` against the single `posts` table, separated by `p.type = 'event'` vs. `p.type = 'announcement'`. Announcements order newest-first (`ORDER BY p.created_at DESC, p.id DESC`), support optional `?campus=`, `?category=`, and clamped `?limit=` (`1..50`, used by the homepage `"Latest Announcements"` strip with `?limit=3`), and display an `"All Campuses"` badge when `p.campus_id` is `NULL`.
- **Type isolation on detail slugs (`GET /api/events/:slug` & `GET /api/announcements/:slug`):** Each detail query filters on `p.type`, `p.status = 'published'`, and `c.is_active = TRUE`, so event slugs return `404` under `/api/announcements/:slug` and vice versa.
- **Club detail aggregation (`GET /api/clubs/:slug` → `ClubDetailView.jsx`):** `clubController.getPublicClubBySlug` fetches the active club via `findPublicClubBySlug` (`404` for inactive/missing clubs) and loads its upcoming published events (`starts_at >= NOW()`) and published announcements in parallel via `Promise.all`.

### Photo Albums & Safe Image Uploads (Day 11)
- **Route ordering (`albumRoutes.js`):** `doubleCsrfProtection` → `requireLogin` → `requireClubOwnership(getClubIdFromAlbumParam)` run *before* `uploadPhotosMiddleware` buffers any bytes into memory, blocking unauthenticated users (`401`) and other clubs' reps (`403`) before upload parsing begins.
- **In-memory magic-byte validation (`uploadMiddleware.js`):** Uses `multer.memoryStorage()` (`5 MB` per file, max `10` files, MIME + extension pre-filter), verifies binary magic bytes (`JPEG: FF D8 FF`, `PNG: 89 50 4E 47 0D 0A 1A 0A`, `WebP: RIFF...WEBP`) via `detectImageExtension`, and writes verified images to `server/uploads/<crypto.randomUUID()>.<ext>`.
- **Disk + DB cleanup:** PostgreSQL stores only `/uploads/<uuid>.<ext>` in `photos.path` (while files live in git-ignored `server/uploads/`). Deleting a photo (`DELETE /api/photos/:photoId`) or album (`DELETE /api/albums/:albumId`, `ON DELETE CASCADE`) removes both DB rows and disk files via `deleteUploadFile` (`path.basename` prevents traversal).

### Saved Events, Admin-Only Analytics & Sitemap (Day 12)
- **Saved events (`saved_events`, `savedEventRoutes.js`, `SaveEventButton.jsx`, `SavedEventsView.jsx`):** Uses the composite `PRIMARY KEY (user_id, post_id)` with Sequelize `SavedEvent.bulkCreate(..., { ignoreDuplicates: true })` (`ON CONFLICT DO NOTHING`) so repeated saves stay idempotent without duplicates. All endpoints require `requireLogin` + CSRF tokens on `POST`/`DELETE`, derive `userId` strictly from `req.user.id` (never `req.body`), verify `isPublishedActiveEvent`, and return bookmarks soonest-first (`starts_at ASC, id ASC`). Logged-out clicks on `SaveEventButton` redirect to `/login`.
- **Admin-only visitor & online-user analytics (`visitMiddleware.js`, `statsService.js`, `statsController.js`, `visitRoutes.js`, `adminRoutes.js`):** Following real-world least-privilege practice, public visitors never see raw traffic or live user counts. `Footer.jsx` sends a silent `GET /api/visits/ping` (`204 No Content`) that sets an `HttpOnly` daily cookie (`campus_hub_visited=YYYY-MM-DD`) and increments `visits` once per day per cookie, while `touchSessionActivity` records throttled `req.session.lastSeen` timestamps (every 60s). Only admins can query `GET /api/admin/stats` (`adminRoutes.js` enforces `requireLogin` + `requireRole('admin')`, `Cache-Control: no-store`) inside `AdminView.jsx`.
- **Dynamic `/sitemap.xml` (`sitemapService.js`, `sitemapController.js`, `sitemapRoutes.js`):** Queries campuses, categories, active clubs, published posts, and active albums via Sequelize in parallel, XML-escapes `<loc>`/`<lastmod>`, and responds with `application/xml; charset=utf-8` (proxied in Vite).

### Admin Console & Role Management (Day 13)
- **Dedicated Admin layout (`App.jsx`, `AdminView.jsx`, `AdminView.css`):** When an authenticated `'admin'` visits `/admin`, `App.jsx` switches from the public `Navbar`/`Footer` shell to the full-bleed dark-sidebar Admin Console (`Overview`, `Approval Queue`, `Users & Roles`, `Clubs & Reps`, `Campuses`, `Categories`), while keeping `ProtectedRoute` active for non-admins.
- **Last-admin & self-demotion protection (`PATCH /api/admin/users/:userId/role` → `userService.updateUserRoleByAdmin`):** Runs inside Sequelize's `sequelize.transaction(...)` with `lock: transaction.LOCK.UPDATE` (`SELECT ... FOR UPDATE`) on admin rows and the target user to prevent concurrent demotion races. Blocks self-demotion (`400 You cannot remove your own admin role`), blocks demoting the last remaining admin (`409 Cannot demote the last remaining administrator`), and automatically removes stale `ClubRep` rows when demoting a user to `'student'`.
- **User & club-rep management (`UsersManager.jsx`, `GET /api/admin/users`):** Lists users with `created_at` and assigned `clubs` (never `password_hash`), supports inline role changes with server error feedback, and lets admins assign or remove club-rep links directly from the users table.

### Backend Performance & API Hardening (Optimizations)
- **PostgreSQL composite indexes (`Post.js`, `Club.js`, `Album.js`, `Photo.js`, `ClubRep.js`, mirrored in `schema.sql`):** Indexes on `posts(type, status, starts_at)`, `posts(club_id, status)`, `posts(status, created_at)`, `clubs(is_active, campus_id)`, `albums(club_id)`, `photos(album_id)`, and `club_reps(club_id)` keep homepage feeds, campus/category filters, club pages, and moderation queues fast without scanning full tables.
- **Immutable browser cache for `/uploads/*` (`server/src/index.js`):** Serves uploaded gallery images with `maxAge: '30d'` and `immutable: true`—completely safe because `uploadMiddleware.js` assigns each uploaded file a fresh UUID filename that never mutates.
- **Auth rate limiting (`rateLimitMiddleware.js` → `authRoutes.js`):** Uses `express-rate-limit` on `POST /api/auth/login` (20 attempts / 15 min) and `POST /api/auth/register` (15 attempts / 15 min) to slow brute-force guessing and signup spam while returning clean JSON `429` responses.
- **JSON 404 & global error middleware (`server/src/index.js`):** Explicit `express.json({ limit: '100kb' })`, `/api` 404 JSON fallback (`{ error: 'API endpoint not found' }`), and 4-argument Express error handler ensure unknown API routes and malformed JSON payloads return clean JSON (`404`/`400`/`500`) instead of Express HTML error pages.

### Responsive Design & Frontend Performance (Day 14 Implemented)
- **How does the layout change on a small screen, and which Bootstrap classes are responsible?**
  - **Navigation (`Navbar.jsx` & `app.css`):** `<BootstrapNavbar expand="md">` collapses links behind `<BootstrapNavbar.Toggle>` below `768px` (`md`), manages `expanded` state so tapping any link closes the mobile drawer, uses `NavLink` (`aria-current="page"`) with a left indicator bar on mobile and bottom underline on desktop, and adds a `"Skip to main content"` (`visually-hidden-focusable`) accessibility link.
  - **Filter bars (`HomeView.jsx`, `AnnouncementsView.jsx`, `ClubsView.jsx`):** Use `<Row className="g-3">` and responsive columns (`Col xs={12} lg={7}`, `Col xs={12} sm={8} lg={3}`, `Col xs={12} sm={4} lg={2}`), plus `d-flex flex-wrap gap-2` so campus buttons stack and wrap smoothly on a 375px phone screen without horizontal overflow.
  - **Card grids & typography (`app.css`):** `<Row xs={1} md={2} lg={3} className="g-4">` shows 1 card per row on phones, 2 on tablets, and 3 on laptops; `.card-title, .card-text { overflow-wrap: anywhere; }` prevents long Turkish titles or URLs from breaking mobile card width.
  - **Admin Console on phone vs. laptop (`AdminView.jsx`, `AdminView.css`, `UsersManager.jsx`):** Uses `d-flex flex-column flex-lg-row` so the dark navigation sits as a horizontal wrapped bar above `<main>` on phones/tablets and switches to a fixed `250px` sidebar at `lg` (`992px+`). `.admin-console-main` sets `min-width: 0; overflow-x: clip;` so `.table-responsive` scrolls wide tables (such as `Users & Roles`) internally instead of expanding the whole viewport, and unknown React URLs hit `<Route path="*">` ("Page not found").
  - **Code splitting (`App.jsx`):** Uses `React.lazy()` + `<Suspense>` for `AdminView` and `RepPanelView` so regular students don't download admin/rep bundle code (`AdminView` and `RepPanelView` emit separate Vite chunks), while gallery photos use `loading="lazy"`.

### Turkish-First Localization, Admin UX Polish & Auto-Generated Slugs
- **Why use a custom `LanguageContext` instead of an external library?**
  - `client/src/i18n/translations.js` stores a plain `{ tr, en }` dictionary, and `client/src/i18n/LanguageContext.jsx` exposes `{ lang, locale, setLang, toggleLang, t }` defaulting to `'tr'`, persisted in `localStorage` (`campus_hub_lang`), while keeping `document.documentElement.lang` and `document.title` synchronized. Both `Navbar.jsx` and `AdminView.jsx` show the active language short code (`TR` or `EN`) on a single toggle button. Internal API enums (`role`, `status`, `type`) stay in English so backend contracts remain clean.
- **Why are campuses static/read-only, and how does the Admin Console avoid cluttered `<select>` dropdowns?**
  - Samsun Üniversitesi campuses (`Ballıca`, `Canik`, `Kavak`) are predefined in `seed.js` and exposed read-only via `GET /api/campuses` (no add/edit/delete endpoints; `AdminView.jsx` displays a read-only `Kampüsler` tab with club counts).
  - Form campus pickers in `ClubsManager.jsx` and `CreatePostForm.jsx` use 1-click pill buttons, while large lists (`UsersManager.jsx` clubs picker and `ClubsManager.jsx` rep picker) use a lightweight `SearchableSelect.jsx` (`<Form.Control type="search">` + inline `ListGroup`) alongside user/club search bars and contextual role buttons (since new signups already default to `student`, students only show `Make Admin` rather than a redundant student role selector).
- **Why doesn't the admin type slugs manually?**
  - `StructureManager.jsx` and `ClubsManager.jsx` only ask for human-readable names; `categoryController.js` and `clubController.js` derive unique Turkish-safe URL slugs automatically with `generateUniqueSlug()` (`Ç -> c`, `Ğ -> g`, `İ -> i`, `Ö -> o`, `Ş -> s`, `Ü -> u`) on creation and keep existing slugs stable on rename unless explicitly changed.

---

## 7. Section 9 Oral-Exam Questions (`PLAN.md`)

### 1. How does a login session work, and where is it stored?
*(Implemented in `server/src/middleware/session.js`, `server/src/controllers/authController.js`, and `server/src/services/userService.js`.)*
When a user registers or logs in, `authController` verifies credentials, regenerates the session ID (`regenerateSession`), sets `req.session.userId`, and `await saveSession(req)` saves the session row (`sid`, `sess`, `expire`) into PostgreSQL's `session` table via `connect-pg-simple`. Express sends back an `HttpOnly`, `SameSite=Lax` signed cookie (`connect.sid`) holding only the session ID. On later requests, `sessionMiddleware` verifies the signature, loads the session from PostgreSQL into `req.session`, and `GET /api/me` fetches fresh `{ id, name, email, role }` from `users` (never `password_hash`). On logout, `destroySession` deletes the DB row and `res.clearCookie` clears the cookie.

### 2. Why `bcrypt` instead of a plain or SHA hash?
*(Implemented in `server/src/controllers/authController.js` with `SALT_ROUNDS = 10` and `authValidator.js` capping passwords at 72 characters.)*
- Plain hashes like SHA-256 are designed to be **fast** (billions of guesses per second on a GPU) and without a unique per-user **salt**, identical passwords produce identical hashes (vulnerable to rainbow tables).
- `bcrypt.hash(password, 10)` automatically generates a random per-user **salt** (embedded in the `$2b$10$...` hash string) and is deliberately **slow** ($2^{10}$ rounds), making offline brute-force attacks vastly more expensive if `users` is ever leaked. Passwords are capped at 72 characters because `bcrypt` truncates inputs beyond 72 bytes.

### 3. What is CSRF, and how does your token check stop it?
*(Implemented on Day 5 in `server/src/middleware/csrfMiddleware.js`, `csrfController.js`, `csrfRoutes.js`, `server/src/index.js`, and `client/src/utils/api.js`.)*
- **The attack (Cross-Site Request Forgery):** While a user is logged into our hub (`connect.sid` cookie stored in the browser), they visit a malicious website that submits a hidden form or `fetch` `POST`/`PUT`/`DELETE` to `localhost:5173/api/...`. Because browsers attach cookies automatically on matching-site requests, Express would otherwise think the logged-in user clicked that button.
- **How our token check stops it:** Every write request must include an `X-CSRF-Token` header fetched from `GET /api/csrf-token` that matches the `HttpOnly` signed CSRF cookie (`<hmac>.<randomHex>`). An attacker's site cannot read `GET /api/csrf-token` or set cross-origin custom headers because of the browser's Same-Origin Policy, cannot read the `HttpOnly` cookie, and cannot forge the HMAC without `CSRF_SECRET` + `req.session.id`—so forged requests fail validation with `403 Forbidden`.
- **Why JWT in `localStorage` wouldn't have this problem (and why we avoided it anyway):** A `localStorage` token isn't sent automatically by the browser (JS attaches an `Authorization` header manually), so it isn't vulnerable to CSRF—but any XSS bug lets malicious JS steal it immediately. Cookie sessions (`HttpOnly`) plus `csrf-csrf` protect against both XSS token theft and CSRF, and allow instant server-side logout/revocation in PostgreSQL.

### 4. Why cookie sessions rather than JWT here?
- **Security:** Storing a JWT in `localStorage` exposes it to JavaScript/XSS theft, and stateless JWTs cannot easily be revoked before they expire (e.g., on logout or role downgrade) without building a server-side denylist anyway.
- **Rubric alignment:** Cookie sessions with `HttpOnly` keep credentials hidden from JS, allow instant revocation in PostgreSQL, feed the Day 12 online-user counter, and make Day 5's CSRF protection genuinely meaningful (because browsers send cookies automatically on cross-site requests).

### 5. How does your slug function handle `ı`, `ş` or duplicate titles?
*(Implemented on Day 7 in `server/src/utils/slugify.js`, unit-tested in `server/test/slugify.test.js`, and wired into `server/src/controllers/postController.js`.)*
- **Turkish character mapping *before* lowercasing:** JavaScript's built-in `.toLowerCase()` converts uppercase dotted `İ` into `'i\u0307'` (an `i` plus a combining dot-above), which leaves stray diacritics if you lowercase first. Our `slugify()` maps `ç Ç ğ Ğ ı I İ i ö Ö ş Ş ü Ü` to ASCII (`c`, `g`, `i`, `o`, `s`, `u`) via `TURKISH_CHAR_MAP` **before** calling `.toLowerCase()`.
- **Walkthrough of `"Yapay Zeka Çalıştayı: Işık & Gölge!"`:**
  1. Turkish map → `"Yapay Zeka Calistayi: isik & Golge!"`
  2. `.toLowerCase()` + `.normalize('NFKD')` + strip combining marks → `"yapay zeka calistayi: isik & golge!"`
  3. Replace non-`[a-z0-9]` runs with `-`, trim leading/trailing `-`, cap at 80 chars, fallback `'post'` → **`"yapay-zeka-calistayi-isik-golge"`**.
- **Duplicate titles:** `generateUniqueSlug(title, postSlugExists)` queries `SELECT 1 FROM posts WHERE slug = $1` for `base`; if taken, it loops `base-2`, `base-3`, ... until finding an unused slug (and `postController.js` retries up to 3 times if two concurrent requests race on `23505`).

### 6. How do you stop a rep from editing another club's posts?
*(Implemented on Day 4 in `server/src/services/clubRepService.js`, `server/src/middleware/authMiddleware.js`, and `server/src/routes/accessRoutes.js`.)*
- **Database side:** Every post stores `club_id`, and `club_reps (user_id, club_id)` lists which clubs each rep is allowed to manage.
- **Server enforcement (`requireLogin` → `requireClubOwnership(getClubIdFromPostParam)`):** `getClubIdFromPostParam` ignores any `clubId` sent in the request body and looks up the post's real `club_id` from PostgreSQL (`findPostClubId`). Admins bypass the check; for a `club_rep`, `isClubRep(req.user.id, clubId)` queries `club_reps` and returns `403 Forbidden` if there is no matching row.

### 7. Why is hiding a button in React not enough?
*(Implemented on Day 4 across `client/src/partials/Navbar.jsx`, `client/src/components/ProtectedRoute.jsx`, and Express `accessRoutes.js`.)*
React runs entirely in the user's browser: anyone can type `/admin` directly in the address bar, inspect or modify React state in DevTools, or bypass the UI altogether with `curl` / `fetch('/api/admin/overview')`. Hiding links in `Navbar.jsx` and blocking routes in `ProtectedRoute.jsx` are **UX only**; real security is enforced on the Express server (`requireLogin`, `requireRole`, `requireClubOwnership`), which returns `401`/`403` regardless of what the client displays.

### 8. How does the post approval flow work, and who can do each step?
*(Implemented across `schema.sql`, `server/src/services/postService.js`, `postValidator.js`, `postController.js`, `postRoutes.js`, `RepPanelView.jsx`, `RepPostsList.jsx`, and `ApprovalQueue.jsx`.)*
- **Status flow (`posts.status` CHECK constraint):** `draft -> pending -> published` or `rejected` (recording `reviewed_by` and `rejection_reason`), and `published --(edit)--> pending`.
- **Who can do each transition:**
  - **Create / Save `draft` or submit `pending` (`POST /api/posts`, `POST /api/posts/:postId/submit`, `PUT /api/posts/:postId`):** owning `club_rep` (verified via `requireClubOwnership` against `club_reps`) or `admin`. Editing a `published` post automatically forces `status = 'pending'` and clears `reviewed_by`/`rejection_reason` so published content cannot skip re-review.
  - **Approve (`published`) or Reject (`rejected` with required reason):** **`admin` only** (`requireRole('admin')` on `POST /api/admin/posts/:postId/approve` and `/reject`, plus SQL `WHERE status = 'pending'`). A club rep attempting to approve their own post receives `403 Forbidden`.

### 9. How do you count visitors and online users, and how accurate is it?
*(Implemented on Day 12 in `server/src/middleware/visitMiddleware.js`, `server/src/services/statsService.js`, `statsController.js`, `statsRoutes.js`, `Footer.jsx`, and `AdminView.jsx`.)*
- **Daily unique visitors (`visits` table):** On page load, `Footer.jsx` sends a silent `GET /api/visits/ping` (`204 No Content`). If the browser does not yet carry today's `HttpOnly` `campus_hub_visited=YYYY-MM-DD` cookie, Express sets it and runs `INSERT INTO visits (day, count) VALUES (CURRENT_DATE, 1) ON CONFLICT (day) DO UPDATE SET count = visits.count + 1`.
- **Online users (`session` table):** For logged-in requests, `touchSessionActivity` updates `req.session.lastSeen` (throttled to every 60s), and `Footer.jsx` sends a 2-minute heartbeat while signed in. `getOnlineUsersCount()` queries `COUNT(DISTINCT (sess->>'userId'))` from PostgreSQL `session` where `expire > NOW()` and `lastSeen` is within the last 5 minutes.
- **Why admin-only (`GET /api/admin/stats`):** Following real-world least-privilege practice, raw visit totals and live user counts are hidden from the public footer and shown only inside the Admin Panel (`/admin`).
- **Accuracy & edge cases:** Deleting cookies, opening incognito windows, switching browsers, or bots ignoring cookies inflate daily visits, while students sharing one lab browser profile undercount; logged-out visitors do not have a session row (`saveUninitialized: false`) so `onlineUsers` tracks authenticated users, and a user who closes their tab stays counted for up to 5 minutes unless they click Log out.

### 10. What stops someone uploading a malicious file?
*(Implemented on Day 11 in `server/src/routes/albumRoutes.js`, `server/src/middleware/uploadMiddleware.js`, `server/src/controllers/albumController.js`, and `server/src/index.js`.)*
Four defense layers block malicious uploads before and after parsing:
1. **Authentication & ownership before buffering:** `doubleCsrfProtection`, `requireLogin`, and `requireClubOwnership(getClubIdFromAlbumParam)` execute before `uploadPhotosMiddleware`, so unauthorized users never even get to upload bytes into memory.
2. **MIME, extension & size caps:** `multer.memoryStorage()` limits uploads to `5 MB` per file (`10` files max) and `fileFilter` rejects any file whose MIME type or extension is not JPEG, PNG, or WebP.
3. **Magic-byte inspection before disk write:** `detectImageExtension(file.buffer)` inspects raw binary headers (`FF D8 FF` for JPEG, `89 50 4E 47 0D 0A 1A 0A` for PNG, `RIFF...WEBP` for WebP) across all buffered files *before* writing anything to disk, so a PHP/JS script renamed `evil.jpg` fails with `400`.
4. **UUID filenames & read-only serving:** Saved files receive server-generated `crypto.randomUUID() + '.' + ext` names in `server/uploads/` (never trusting `originalname`), only `/uploads/<uuid>.<ext>` is stored in `photos.path`, and `express.static(..., { dotfiles: 'deny', index: false })` runs behind `helmet()`'s `X-Content-Type-Options: nosniff` header.

### 11. Why one `posts` table for events and announcements?
Events and announcements share almost every column (`club_id`, `author_id`, `category_id`, `campus_id`, `title`, `slug`, `body`, `status`, `reviewed_by`, `rejection_reason`, `created_at`) and go through the exact same admin approval workflow. Keeping them in one `posts` table avoids duplicating schema, routes, and approval queues—`type` (`'event'` vs. `'announcement'`) separates them in queries, while event-only fields (`starts_at`, `venue`) are simply left `NULL` for announcements.

### 12. How is the sitemap generated?
*(Implemented on Day 12 in `server/src/services/sitemapService.js`, `sitemapController.js`, `sitemapRoutes.js`, `server/src/index.js`, and `client/vite.config.js`.)*
`GET /sitemap.xml` queries PostgreSQL dynamically via `getSitemapData()` (`Promise.all` across campuses, categories, active clubs, published posts, and active club albums—explicitly excluding drafts, pending/rejected posts, and deactivated clubs). `getSitemapXml()` builds `<url><loc>...</loc>[<lastmod>YYYY-MM-DD</lastmod>]</url>` entries with XML character escaping (`&`, `<`, `>`, `"`, `'`), appends query/slug URLs (`/`, `/announcements`, `/clubs`, `/?campus=`, `/?category=`, `/clubs/:slug`, `/events/:slug`, `/announcements/:slug`, `/albums/:slug`), and responds with `Content-Type: application/xml; charset=utf-8` (proxied from Vite to Express).

### 13. If I ask you to add a new role or change a rule right now, where would you do it?
*(Database, Day 4 enforcement, and Day 13 Admin user-role management UI implemented.)*
- **Database level (`schema.sql`):** Update the `CHECK (role IN ('student', 'club_rep', 'admin'))` constraint on `users.role` (via `ALTER TABLE users DROP CONSTRAINT ...; ADD CONSTRAINT ...`).
- **Backend validation & authorization (`server/src/middleware/validators/userValidator.js`, `server/src/routes/*Routes.js`, & `server/src/middleware/authMiddleware.js`):** Update the allowed roles list in `updateUserRoleRules`, the `requireRole(...)` calls on relevant Express routes, or `requireClubOwnership` if club-level rules change.
- **Frontend UI (`client/src/partials/Navbar.jsx`, `client/src/App.jsx` `<ProtectedRoute allowedRoles={...}>`, `client/src/components/admin/UsersManager.jsx`, and `client/src/views/AdminView.jsx`):** Update the visible navigation links, `allowedRoles` props, and the Admin role `<select>` options.
