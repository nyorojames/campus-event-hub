# 09 — Saved Events (Bookmarks)

## 1. Overview (What & Why)
Only students (`student`) can bookmark published upcoming events and view them sorted soonest-first on `/saved` (`Kaydedilenler`):
- Logged-out visitors clicking **Kaydet** / **Save** are redirected to `/login` and returned automatically to the exact event page once signed in.
- Each user's saved list is strictly private to `req.user.id`.
- Club reps and admins do not see the save button or the `Kaydedilenler` link; the API answers them with 403.

---

## 2. Database & API Design

### Composite Primary Key (`saved_events`)
- Columns: `user_id` (`REFERENCES users(id) ON DELETE CASCADE`), `post_id` (`REFERENCES posts(id) ON DELETE CASCADE`), `created_at`.
- **`PRIMARY KEY (user_id, post_id)`:** Enforces uniqueness at the database level so a user cannot bookmark the same event twice.
- In `savedEventService.js`, `saveEventForUser(userId, postId)` uses `SavedEvent.bulkCreate([{ user_id: userId, post_id: postId }], { ignoreDuplicates: true })` (PostgreSQL `ON CONFLICT DO NOTHING`), making saving idempotent.

### Endpoints (`server/src/routes/savedEventRoutes.js`)
Every route runs `requireLogin` (and writes require a valid `X-CSRF-Token`):

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/saved-events` | `GET` | Returns `{ savedIds, events }` for `req.user.id` ordered soonest-first (`published` events from active clubs only) |
| `/api/saved-events/:postId` | `POST` | Validates `postId` is a published event of an active club (`404` otherwise) and saves bookmark |
| `/api/saved-events/:postId` | `DELETE` | Removes `(req.user.id, postId)` bookmark |

---

## 3. Files & Responsibilities
- `server/src/models/SavedEvent.js` — Composite PK model & `ON DELETE CASCADE` definitions
- `server/src/services/savedEventService.js` — `isPublishedActiveEvent`, `saveEventForUser`, `unsaveEventForUser`, `findSavedEventsByUser`
- `server/src/controllers/savedEventController.js` — Takes `userId` exclusively from `req.user.id` (never `req.body.userId`)
- `server/src/routes/savedEventRoutes.js` — Mounts routes under `/api/saved-events` behind `requireLogin` and `requireRole('student')`
- `client/src/App.jsx` — Holds shared `savedEventIds` `Set`, passes navbar `savedCount` badge and `handleToggleSaveEvent`
- `client/src/components/EventCard.jsx` — The event card used on the home page, club pages and saved events (badges, date, venue, the "past event" badge, and the save button)
- `client/src/components/SaveEventButton.jsx` — Reusable toggle button; redirects logged-out clicks to `/login` with `{ state: { from } }`; hidden for reps and admins
- `client/src/views/LoginView.jsx` — Validates internal `from` path (starting with `/` and not `//`) to redirect back after login
- `client/src/views/SavedEventsView.jsx` — Lists the user's saved events as `EventCard`s and removes a card as soon as it is unsaved

---

## 4. Security & Edge Cases
- **Never trust `userId` from the request body:** Controllers read `req.user.id` derived from the verified `express-session` cookie (`requireLogin`), preventing users from reading or modifying anyone else's bookmarks.
- **Non-published / announcement / deactivated-club protection:** `POST /api/saved-events/:postId` verifies `isPublishedActiveEvent(postId)` before inserting so users cannot bookmark drafts, pending posts, announcements, or deactivated club posts.
- **Open-redirect defense in `LoginView.jsx`:** Redirect checks `rawFrom.startsWith('/') && !rawFrom.startsWith('//')` so crafted external URLs cannot hijack login redirects.

---

## 5. 60-Second Oral-Exam Summary
- **`saved_events` uses composite primary key `(user_id, post_id)`** paired with `ignoreDuplicates: true`, making duplicate bookmarks impossible at the DB level.
- **Ownership comes strictly from `req.user.id` (the PostgreSQL session)**, never from client request bodies.
- **CSRF protection covers `POST`/`DELETE /api/saved-events/:postId`**, and logged-out users are redirected cleanly back after signing in.
