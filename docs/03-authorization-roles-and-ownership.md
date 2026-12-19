# 03 — Authorization, Roles & Ownership

## 1. Overview (What & Why)
Every action in Campus Event Hub is governed by **four roles** (`visitor` / logged-out, `student`, `club_rep`, `admin`). Authorization checks run in **two places**:
1. **UI convenience (`client/`):** Hides admin/rep links in `Navbar.jsx` and guards client routes with `ProtectedRoute.jsx`.
2. **Real security enforcement (`server/`):** Middleware in `authMiddleware.js` rejects any unauthorized request with **`401 Unauthorized`** or **`403 Forbidden`**, even if sent directly via `curl` or DevTools.

---

## 2. Permission Matrix

| Action | Visitor | Student | Club Rep (`club_rep`) | Admin (`admin`) |
| --- | :---: | :---: | :---: | :---: |
| View published events, announcements, clubs, albums | Yes | Yes | Yes | Yes |
| Register / sign in | Yes | — | — | — |
| Save / unsave published events, view `/saved` | No | Yes | No | No |
| Create / edit / submit posts for a club | No | No | **Own clubs only** | Any club |
| Create / delete albums, upload / delete photos | No | No | **Own clubs only** | Any club |
| Approve / reject pending posts | No | No | No | **Yes** |
| Manage categories, clubs, users, roles, reps | No | No | No | **Yes** |

---

## 3. Server Middleware Pipeline (`server/src/middleware/authMiddleware.js`)

### 1. `requireLogin`
- Checks `req.session?.userId`. If missing, returns `401 Login required`.
- Loads fresh `{ id, name, email, role }` from PostgreSQL via `findUserById(req.session.userId)` and attaches it to `req.user`.
- If the user row was deleted while a cookie still existed, destroys the stale session and returns `401`.
- Reading the role fresh from DB ensures a role promotion or demotion takes effect immediately without requiring re-login.

### 2. `requireRole(...allowedRoles)`
- Must run after `requireLogin`.
- Checks `allowedRoles.includes(req.user.role)`. For example:
  - `adminRoutes.js` applies `router.use(requireLogin, requireRole('admin'))` to every admin route.
  - `repRoutes.js` restricts club-rep listing routes to `'club_rep'` and `'admin'`.
- Returns `403` if the role is not permitted.

### 3. `requireClubOwnership(resolveClubId)`
Used on post mutations (`/api/posts`) and gallery mutations (`/api/albums`, `/api/photos`) so a rep of Club A can **never** touch Club B's data:
1. Confirms `req.user` exists (`401`) and has role `'admin'` or `'club_rep'` (`403` for `'student'`).
2. Resolves the target `clubId` from PostgreSQL via a resolver function:
   - `getClubIdFromBody(req)` — used when creating a new post or album
   - `getClubIdFromPostParam(req)` — looks up `post.club_id` from PostgreSQL (`findPostClubId`) — **ignores any `clubId` sent in `req.body`!**
   - `getClubIdFromAlbumParam(req)` — looks up `album.club_id` (`findAlbumClubId`)
   - `getClubIdFromPhotoParam(req)` — joins `photos → albums` to find `album.club_id` (`findPhotoClubId`)
3. If `req.user.role === 'admin'`, calls `next()` (admins can manage any club).
4. Otherwise checks `await isClubRep(req.user.id, resolved.clubId)` against the `club_reps` junction table; returns `403 You can only manage your own club` if no row exists.

---

## 4. Files & Responsibilities
- `server/src/middleware/authMiddleware.js` — `requireLogin`, `requireRole`, `requireClubOwnership`, and all 5 `getClubIdFrom*` resolvers
- `server/src/services/clubRepService.js` — Sequelize lookups (`isClubRep`, `findPostClubId`, `findAlbumClubId`, `findPhotoClubId`, `findClubsForRep`)
- `server/src/routes/adminRoutes.js` — Enforces `requireLogin, requireRole('admin')` across `/api/admin/*`
- `server/src/routes/repRoutes.js` — Enforces `requireLogin, requireRole('club_rep', 'admin')` across `/api/rep/*`
- `server/src/routes/postRoutes.js`, `albumRoutes.js`, `photoRoutes.js` — Enforces `requireClubOwnership(...)` per route
- `client/src/components/ProtectedRoute.jsx` — React route guard redirecting unauthenticated users to `/login` and showing a localized "Access denied" message for insufficient roles
- `client/src/partials/Navbar.jsx` — Conditionally renders `Saved Events` (students), `Club Panel`, and `Admin` links

---

## 5. Security, Validation & Edge Cases
- **Why isn't hiding buttons in React enough?** Anyone can open `/admin/users` directly in the URL bar or send `fetch('/api/admin/users')` or `curl` without touching React. Only Express middleware protects data and mutations.
- **Spoofed `clubId` prevention:** When editing a post, `getClubIdFromPostParam` always looks up `posts.club_id` in PostgreSQL rather than trusting `req.body.clubId`.
- **Deleted user protection:** Because `requireLogin` re-queries `users` on every protected request, deleting or demoting an account takes effect immediately.

---

## 6. 60-Second Oral-Exam Summary
- **Three ordered guards** protect routes: `requireLogin` (who are you?) → `requireRole` (what role do you hold?) → `requireClubOwnership` (do you manage *this* club in `club_reps`?).
- **Resource ownership is resolved from PostgreSQL**, never from request bodies, preventing ID tampering across clubs.
- **React's `ProtectedRoute` and conditional links improve UX only;** Express returns `401`/`403` regardless of what the UI shows.
