# 04 — CSRF Protection

## 1. Overview (What & Why)
Because Campus Event Hub uses **cookie-based sessions (`connect.sid`)**, browsers automatically attach session cookies on requests to our origin. A **Cross-Site Request Forgery (CSRF)** attack exploits this: if a logged-in student visits a malicious third-party website that submits a hidden form or `fetch()` to `/api/saved-events/1` or `/api/posts`, the browser sends `connect.sid` automatically unless Express demands extra proof that only our own frontend can read.

We prevent CSRF using **`csrf-csrf`** (`doubleCsrf` signed double-submit cookie pattern).

---

## 2. End-to-End Flow
1. **Frontend write attempt (`client/src/utils/api.js`):**
   - Any `POST`, `PUT`, `PATCH`, or `DELETE` call goes through `apiFetch(url, options)`.
   - If `cachedCsrfToken` in RAM is empty, `apiFetch` first calls `GET /api/csrf-token` with `credentials: 'include'`.
2. **Token generation (`server/src/controllers/csrfController.js`):**
   - `generateCsrfToken(req, res)` creates a random token bound to an HMAC signature with `CSRF_SECRET` and the caller's session identifier (`req.session?.userId ? req.session.id : 'anonymous'`).
   - It stores the signed cookie in an **`HttpOnly`, `SameSite=Lax`** cookie (`campus-hub.x-csrf-token`) and returns the token string in JSON (`{ csrfToken }`).
3. **Request verification (`server/src/index.js` → `doubleCsrfProtection`):**
   - Mounted on `/api` *after* `sessionMiddleware` and public read-only `/api/csrf-token` and `/api/visits`.
   - `GET`, `HEAD`, and `OPTIONS` are ignored; all write methods must provide matching `X-CSRF-Token` header + signed cookie.
   - Missing or forged tokens trigger `csrfErrorHandler`, returning **`403 Invalid or missing CSRF token`** as clean JSON.
4. **Stale token retry:** if a write comes back `403` with `code: 'EBADCSRFTOKEN'` (for example the server session expired, or the user logged in or out in another tab), `apiFetch` clears the cached token, fetches a fresh one and retries the request once.
5. **Auth state transitions (`clearCsrfToken` / `clearCsrfCookie`):**
   - Because `getSessionIdentifier` changes between `'anonymous'` and the new `req.session.id` on `register`, `login`, and `logout`, both client (`clearCsrfToken()`) and server (`clearCsrfCookie(res)`) reset the token so the next mutation fetches a token bound to the new session.

---

## 3. Why Attackers Cannot Forge the Token
1. **Cannot read `/api/csrf-token`:** Browser Same-Origin Policy blocks cross-origin JavaScript from reading the JSON response of `/api/csrf-token`.
2. **Cannot read the cookie:** The CSRF cookie is `HttpOnly`, blocking JS access even from `document.cookie`.
3. **Cannot set custom headers cross-origin from HTML forms** (and preflight CORS blocks unauthorized custom `X-CSRF-Token` headers from foreign origins).
4. **Cannot sign a custom cookie:** Without `process.env.CSRF_SECRET` and the user's `req.session.id`, an attacker cannot compute a valid HMAC token pair.

---

## 4. Files & Responsibilities
- `server/src/middleware/csrfMiddleware.js` — Configures `doubleCsrf`, `getSessionIdentifier`, `clearCsrfCookie`, and `csrfErrorHandler`
- `server/src/controllers/csrfController.js` — `getCsrfToken` issuing `{ csrfToken }`
- `server/src/routes/csrfRoutes.js` — Exposes `GET /api/csrf-token`
- `server/src/index.js` — Applies `doubleCsrfProtection` to `/api` and `csrfErrorHandler` after all API routes
- `client/src/utils/api.js` — `apiFetch()` automatically fetches/caches `X-CSRF-Token` in RAM for `POST`/`PUT`/`PATCH`/`DELETE` and provides `clearCsrfToken()`; `apiJson()` is `apiFetch` + read the JSON + throw the server's error message

---

## 5. Edge Cases & Configuration Notes
- **Why bind `'anonymous'` before login?** Because `saveUninitialized: false` means logged-out visitors don't have a saved `connect.sid` yet; binding anonymous visitors to `'anonymous'` lets `POST /api/auth/login` and `/register` still enjoy CSRF protection, after which the session ID binds the token strictly to that user's session.
- **Why cache the CSRF token in module RAM instead of `localStorage`?** Keeping it in memory avoids persistent storage clutter and clears cleanly on page reload or `clearCsrfToken()`.

---

## 6. 60-Second Oral-Exam Summary
- **Browsers auto-send `connect.sid` cookies cross-site**, so Express verifies a matching `X-CSRF-Token` header against a signed `HttpOnly` cookie on every state-changing `/api` request.
- **Same-Origin Policy + `CSRF_SECRET` HMAC + session binding** stop external sites from reading or forging a valid token pair (`403 Forbidden` when missing/invalid).
- **Middleware order matters:** `cookieParser` and `sessionMiddleware` run *before* `doubleCsrfProtection` so `req.session.id` is available to `getSessionIdentifier`.
