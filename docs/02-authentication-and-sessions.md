# 02 — Authentication & Sessions

## 1. Overview (What & Why)
Campus Event Hub uses **server-side cookie sessions** (`express-session` + `connect-pg-simple`) paired with **`bcrypt`** password hashing:
- Passwords are never stored in plain text or returned in JSON responses (`password_hash` is omitted from `/api/me` and admin user queries).
- Storing session state in PostgreSQL's `session` table (rather than server RAM or a browser `localStorage` JWT) keeps logins persistent across restarts, blocks JavaScript cookie theft (`HttpOnly`), supports instant logout/revocation, and gives real meaning to CSRF protection.

---

## 2. End-to-End Flow

### Registration (`POST /api/auth/register`)
1. `registerLimiter` checks rate limits (`15` requests / 15 min).
2. `registerRules` (`authValidator.js`) validates `name` (`2..100`), `email`, and `password` (`8..72` chars — capped at 72 because `bcrypt` truncates longer inputs).
3. `authController.register()` passes the plain password to `userService.createUser()`, which inserts the user with **`role: 'student'` hardcoded** (clients cannot self-assign `admin` or `club_rep`).
4. **Sequelize hook:** before the row is validated and saved, the `beforeValidate` hook in `server/src/models/User.js` replaces the virtual `password` field with `password_hash = await bcrypt.hash(password, 10)` (`SALT_ROUNDS = 10`). The plain password never reaches the database, whichever code creates the user (register, seed, future admin tools). It is `beforeValidate`, not `beforeCreate`, because Sequelize validates *before* `beforeCreate` runs, and `password_hash` is required (`allowNull: false`).
5. Express regenerates the session (`req.session.regenerate`), stores `req.session.userId = user.id`, persists it to PostgreSQL (`req.session.save`), clears any stale CSRF cookie (`clearCsrfCookie`), and returns `201 { user }`.

### Login (`POST /api/auth/login`)
1. `loginLimiter` checks rate limits (`20` requests / 15 min).
2. `findUserByEmail(email)` loads the user record including `password_hash`.
3. `await bcrypt.compare(password, row.password_hash)` verifies the password. Any mismatch or unknown email returns the same generic `401 Invalid email or password` to prevent account enumeration.
4. Express calls `req.session.regenerate(...)` to prevent **session fixation**, sets `req.session.userId = row.id`, configures `maxAge` (`30 days` when `rememberMe` is true, or session-only cookie when false), saves to PostgreSQL, clears stale CSRF cookies, and returns `{ user }` without `password_hash`.

### Session Restore & Logout (`GET /api/me`, `POST /api/auth/logout`)
- On page load, React (`App.jsx`) calls `GET /api/me`, which checks `req.session?.userId` and fetches fresh `{ id, name, email, role }` from PostgreSQL.
- `POST /api/auth/logout` destroys the session row (`req.session.destroy`), clears `connect.sid`, and clears the CSRF cookie.

---

## 3. Session Cookie & Endpoints

| Endpoint | Method | Purpose | Auth Required | Rate Limited |
| --- | --- | --- | --- | --- |
| `/api/auth/register` | `POST` | Create student account + sign in | No (CSRF required) | Yes (`15 / 15m`) |
| `/api/auth/login` | `POST` | Verify credentials + start session | No (CSRF required) | Yes (`20 / 15m`) |
| `/api/auth/logout` | `POST` | Destroy session row + clear cookies | Yes/Session (CSRF required) | No |
| `/api/me` | `GET` | Return current logged-in user or `null` | Optional | No |

### Session Cookie Flags (`server/src/middleware/session.js`)
- `httpOnly: true` — hidden from `document.cookie` (mitigates XSS theft)
- `sameSite: 'lax'` — sent on same-site requests and top-level navigations
- `secure: process.env.NODE_ENV === 'production'` — HTTPS-only in production while allowing `http://localhost` locally
- `resave: false`, `saveUninitialized: false` — avoids saving empty session rows for anonymous visitors

---

## 4. Files & Responsibilities
- `server/src/middleware/session.js` — Configures `express-session` backed by `connect-pg-simple` (`session` table)
- `server/src/middleware/rateLimitMiddleware.js` — `loginLimiter` and `registerLimiter` using `express-rate-limit`
- `server/src/middleware/validators/authValidator.js` — Registration and login payload validation (`8..72` password rule)
- `server/src/controllers/authController.js` — `register`, `login`, `logout`, `me`, `bcrypt` hashing, session regeneration/destruction
- `server/src/routes/authRoutes.js` — Mounts `/register`, `/login`, `/logout` under `/api/auth`
- `server/src/services/userService.js` — `createUser`, `findUserByEmail`, `findUserById`
- `client/src/views/LoginView.jsx` — Sign-in form, `rememberMe` toggle, password visibility button, safe `from` redirect back after login
- `client/src/views/RegisterView.jsx` — Student registration form

---

## 5. Security, Validation & Edge Cases
- **Why `bcrypt` instead of SHA-256?** SHA-256 is fast (vulnerable to GPU brute-forcing) and unsalted by default (vulnerable to rainbow tables). `bcrypt.hash(..., 10)` embeds a unique random salt per password and runs $2^{10}$ deliberately slow key-derivation rounds.
- **Why regenerate session ID on login/register?** Stops an attacker who pre-planted a known session ID cookie from hijacking the authenticated session once the user logs in.
- **Why `HttpOnly` cookies instead of `localStorage` JWT?** `localStorage` is readable by any script on the page (vulnerable to XSS), and stateless JWTs cannot be immediately invalidated in the database upon logout or role change.

---

## 6. 60-Second Oral-Exam Summary
- **Passwords are hashed automatically by the `User` model's `beforeValidate` hook, and credentials are verified once with `bcrypt.compare`**, and only the random signed `connect.sid` cookie travels back and forth.
- **Actual session state (`userId`, `expire`) lives in PostgreSQL's `session` table**, enabling instant revocation (logout deletes the row).
- **Session fixation, brute-force logins, and mass signups** are blocked via `req.session.regenerate()` + `express-rate-limit` + safe `401` messages.
