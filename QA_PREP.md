# QA Prep — Campus Event Hub

Comprehensive oral-exam study guide for **Campus Event Hub** (Express + PostgreSQL + React/Bootstrap).
Re-read and put answers into your own words as we finish each day. Sections for features not built yet are marked *(To be completed on Day X)* so this guide always matches what is actually in the codebase.

---

## 1. Project Architecture, MVC & Request Flow (Days 1–3)

### High-level split: Express vs. React
- **Express (`server/`) owns all security, data, and server-rendered/special routes:** database queries, sessions, roles, club ownership checks, CSRF validation, Turkish-safe slugs, visitor/online counters, image upload checks, and `/sitemap.xml`.
- **React (`client/`) is only the UI (the View layer):** displays data from `/api/*`, navigates between views via `react-router-dom`, and sends user actions to Express. Hiding a button in React is for UX only, never security.

### End-to-end request flow (`GET /api/health`)
1. **Browser → Vite (`http://localhost:5173`):** When `HomeView` mounts in `client/src/views/HomeView.jsx`, `useEffect` calls `fetch('/api/health', { credentials: 'include' })` (a relative URL on port `5173`).
2. **Vite proxy → Express (`http://localhost:3000`):** `client/vite.config.js` configures `server.proxy: { '/api': 'http://localhost:3000' }`, forwarding `/api/health` to Express without stripping `/api`.
3. **Express MVC pipeline (`server/src/`):**
   - `index.js` runs `express.json()` and `sessionMiddleware`, then passes `/api/health` to `routes/healthRoutes.js`.
   - `routes/healthRoutes.js` maps `GET /health` to `checkHealth` in `controllers/healthController.js`.
   - `controllers/healthController.js` calls `getDatabaseTime()` in `models/healthModel.js`, which queries `SELECT NOW()` via the shared `pg.Pool` in `server/src/db/pool.js`.
4. **PostgreSQL → Express → Vite → Browser:** PostgreSQL returns the timestamp (`result.rows[0].now`), the controller sends `200` JSON (`{ ok: true, time: "..." }`), Vite hands it back to the browser, and `HomeView` stores it in state (`setHealth(data)`) and renders the Bootstrap alert.

### MVC Architecture & Routing (likely oral-exam questions)

- **How is the project organized in MVC?**
  - **Backend (`server/src/`):**
    - **`models/` (`healthModel.js`, `userModel.js`):** plain parameterized `pg` SQL queries only—no knowledge of HTTP `req`/`res`.
    - **`controllers/` (`healthController.js`, `authController.js`):** coordinates HTTP requests, calls models, handles `bcrypt` hashing and session updates, and sends HTTP status codes/JSON—no raw SQL.
    - **`routes/` (`healthRoutes.js`, `authRoutes.js`):** thin URL + HTTP method + middleware wiring only—no business logic or SQL.
    - **`middleware/` (`session.js`, `validators/authValidator.js`):** shared request pipeline checks (session loading, input validation before controllers run, plus Day 4 role/ownership and Day 5 CSRF checks).
    - **`db/` (`pool.js`, `seed.js`):** shared PostgreSQL pool and database seed script.
  - **Frontend (`client/src/` — the View layer):**
    - **`views/` (`HomeView.jsx`, `PlaceholderView.jsx`):** one component per page/route.
    - **`partials/` (`Navbar.jsx`, `Footer.jsx`):** shared layout chrome reused across all routes in `App.jsx`.
  - **Example 5-step trace (`POST /api/auth/register`):**
    `server/src/index.js` (`express.json()` + `sessionMiddleware` + `/api/auth`) → `routes/authRoutes.js` (`POST /register`) → `middleware/validators/authValidator.js` (`registerRules` + `handleValidationErrors`) → `controllers/authController.js` (`register`) → `models/userModel.js` (`createUser`) → `db/pool.js` → PostgreSQL.

- **Why React instead of EJS templates (and why not mix both)?**
  Express requires Node.js on the backend, while React and EJS both perform the exact same **V (View)** job: EJS renders HTML templates on the server (`views/*.ejs`, `views/partials/*.ejs`), whereas React renders UI components in the browser from JSON APIs (`client/src/views/*.jsx`, `client/src/partials/*.jsx`). Mixing both would maintain two separate navbars and rendering engines, so we keep Express focused on Models, Controllers, Routes, and Middleware while React owns the View layer.

- **Why do backend routes start with `/api` instead of `/auth` directly?**
  1. **Avoids route collisions with React:** React owns browser page URLs like `/login`, `/clubs`, `/announcements`, and `/admin`. Prefixing every JSON endpoint with `/api` (`/api/auth/login`, `/api/me`, `/api/health`) cleanly separates HTML page routes from backend JSON routes.
  2. **Single Vite proxy rule:** `client/vite.config.js` only needs one proxy entry (`'/api': 'http://localhost:3000'`) instead of duplicating rules for `/auth`, `/me`, `/clubs`, `/events`, and `/admin`.

- **Why mount `app.use('/api/auth', authRoutes)` in `server/src/index.js`?**
  Mounting the `/api/auth` prefix once in `index.js` avoids repeating `/auth` on every line inside `routes/authRoutes.js` (so it simply declares `/register`, `/login`, and `/logout`), while `app.get('/api/me', me)` keeps `/api/me` at its own clean top-level path per `PLAN.md`.

### Key Day 1–2 implementation choices (likely oral-exam follow-ups)
- **Why proxy `/api` through Vite instead of calling `http://localhost:3000` directly from React?**
  To the browser, every request goes to `http://localhost:5173` (same origin). That avoids CORS errors during development and ensures cookie sessions (Day 3) and CSRF tokens (Day 5) behave cleanly as same-origin requests.
- **Why `"type": "module"` and `node --watch src/index.js` in `server/package.json`?**
  `"type": "module"` enables standard ES module `import` / `export` syntax instead of legacy `require()`. `node --watch` uses Node's built-in file watcher to restart Express on save without installing `nodemon`.
- **Why a shared `pg.Pool` in `server/src/db/pool.js` instead of opening a new client per request?**
  Opening a fresh TCP connection + Postgres authentication on every HTTP request is slow. A `Pool` keeps reusable connections ready and acts as a single source of truth shared by models and `server/src/db/seed.js`.
- **Why `server/.env` and `.gitignore`?**
  Secrets (`DATABASE_URL`, `SESSION_SECRET`) never belong in Git history. Root `.gitignore` ignores `.env`, `node_modules/`, and `server/uploads/` at any folder depth. `import 'dotenv/config'` reads `server/.env` into `process.env` at startup.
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
- **Parameterized SQL (`$1, $2, ...`):** keeps SQL structure separate from values, preventing SQL injection and cleanly handling Turkish UTF-8 characters (`Ballıca Kampüsü`, `Kültür & Sanat`).
- **Idempotency (`ON CONFLICT (slug) DO NOTHING`):** running `npm run seed` multiple times never crashes or creates duplicate campuses, categories, or clubs.
- **Dynamic `campus_id` lookup (`Map` by `slug`):** queries `SELECT id, slug FROM campuses` instead of hardcoding IDs `1, 2, 3`, so the script stays correct even if `SERIAL` IDs shift.
- **`await pool.end()` in `finally`:** closes idle PostgreSQL sockets whether seeding succeeds or fails so Node exits cleanly instead of hanging.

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

---

## 4. Section 9 Oral-Exam Questions (`PLAN.md`)

### 1. How does a login session work, and where is it stored?
*(Implemented in `server/src/middleware/session.js`, `server/src/controllers/authController.js`, and `server/src/models/userModel.js`.)*
When a user registers or logs in, `authController` verifies credentials, regenerates the session ID (`regenerateSession`), sets `req.session.userId`, and `await saveSession(req)` saves the session row (`sid`, `sess`, `expire`) into PostgreSQL's `session` table via `connect-pg-simple`. Express sends back an `HttpOnly`, `SameSite=Lax` signed cookie (`connect.sid`) holding only the session ID. On later requests, `sessionMiddleware` verifies the signature, loads the session from PostgreSQL into `req.session`, and `GET /api/me` fetches fresh `{ id, name, email, role }` from `users` (never `password_hash`). On logout, `destroySession` deletes the DB row and `res.clearCookie` clears the cookie.

### 2. Why `bcrypt` instead of a plain or SHA hash?
*(Implemented in `server/src/controllers/authController.js` with `SALT_ROUNDS = 10` and `authValidator.js` capping passwords at 72 characters.)*
- Plain hashes like SHA-256 are designed to be **fast** (billions of guesses per second on a GPU) and without a unique per-user **salt**, identical passwords produce identical hashes (vulnerable to rainbow tables).
- `bcrypt.hash(password, 10)` automatically generates a random per-user **salt** (embedded in the `$2b$10$...` hash string) and is deliberately **slow** ($2^{10}$ rounds), making offline brute-force attacks vastly more expensive if `users` is ever leaked. Passwords are capped at 72 characters because `bcrypt` truncates inputs beyond 72 bytes.

### 3. What is CSRF, and how does your token check stop it?
*(To be completed on Day 5 when `csrf-csrf` is implemented.)*

### 4. Why cookie sessions rather than JWT here?
- **Security:** Storing a JWT in `localStorage` exposes it to JavaScript/XSS theft, and stateless JWTs cannot easily be revoked before they expire (e.g., on logout or role downgrade) without building a server-side denylist anyway.
- **Rubric alignment:** Cookie sessions with `HttpOnly` keep credentials hidden from JS, allow instant revocation in PostgreSQL, feed the Day 12 online-user counter, and make Day 5's CSRF protection genuinely meaningful (because browsers send cookies automatically on cross-site requests).

### 5. How does your slug function handle `ı`, `ş` or duplicate titles?
*(To be completed on Day 7 when the Turkish-safe slugify utility is written.)*

### 6. How do you stop a rep from editing another club's posts?
*(Database foundation built on Day 1; middleware to be implemented on Day 4.)*
- **Database side (built):** Every post has a `club_id`, and `club_reps (user_id, club_id)` maps each representative to the exact club(s) they are allowed to manage.
- **Server enforcement (Day 4):** `requireClubOwnership` will look up the target post's `club_id` on the server and check `club_reps` for `(req.session.userId, post.club_id)` (bypassing only for `admin`). If no matching row exists, Express returns `403 Forbidden`.

### 7. Why is hiding a button in React not enough?
*(To be expanded with examples on Day 4.)*
React runs in the user's browser, where anyone can open DevTools, inspect network requests, or send a direct `POST`/`PUT`/`DELETE` request via `curl` or `fetch` bypassing the UI entirely. Real authorization must always be enforced on Express middleware before touching the database.

### 8. How does the post approval flow work, and who can do each step?
*(Database constraint built on Day 1; routes to be implemented on Days 7–8.)*
- **Status flow enforced in `posts.status` (`schema.sql`):** `draft -> pending -> published` or `rejected` (with `reviewed_by` and optional `rejection_reason`).
- **Roles (`PLAN.md` permission matrix):** A `club_rep` (for their own club) or `admin` can create/submit posts (`pending`), while only an `admin` can approve (`published`) or reject (`rejected`).

### 9. How do you count visitors and online users, and how accurate is it?
*(Tables planned — `visits (day, count)` built in `schema.sql`, `session` table active in Day 3; counter logic to be implemented on Day 12.)*

### 10. What stops someone uploading a malicious file?
*(Database stores paths in `photos.path`; `multer` validation to be implemented on Day 11.)*

### 11. Why one `posts` table for events and announcements?
Events and announcements share almost every column (`club_id`, `author_id`, `category_id`, `campus_id`, `title`, `slug`, `body`, `status`, `reviewed_by`, `rejection_reason`, `created_at`) and go through the exact same admin approval workflow. Keeping them in one `posts` table avoids duplicating schema, routes, and approval queues—`type` (`'event'` vs. `'announcement'`) separates them in queries, while event-only fields (`starts_at`, `venue`) are simply left `NULL` for announcements.

### 12. How is the sitemap generated?
*(To be completed on Day 12 when `/sitemap.xml` is implemented.)*

### 13. If I ask you to add a new role or change a rule right now, where would you do it?
*(Database side built on Day 1; role/ownership middleware & UI to be added on Day 4.)*
- **Database level (`schema.sql`):** Update the `CHECK (role IN ('student', 'club_rep', 'admin'))` constraint on `users.role` (via `ALTER TABLE users DROP CONSTRAINT ...; ADD CONSTRAINT ...`).
- **Backend authorization (Day 4):** Update the `requireRole(...)` middleware calls on the relevant Express routes.
- **Frontend UI (Day 4 & Day 13):** Update conditional UI/navigation (`partials/Navbar.jsx`, views) and the Admin user-role selector so the new role can be assigned and used.
