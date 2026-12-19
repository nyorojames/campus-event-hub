# 07 — Clubs, Campuses & Categories

## 1. Overview (What & Why)
Structural entities organize events and clubs across Samsun Üniversitesi:
- **Campuses (`campuses`):** Static predefined list (`Ballıca Kampüsü`, `Canik Kampüsü`, `Kavak Kampüsü`) seeded by `seed.js`. Since university campuses rarely change, there are **no Admin Add/Edit/Delete API endpoints** for campuses, and no admin page for them.
- **Categories (`categories`):** Admin-managed topics (`Teknoloji`, `Kültür & Sanat`, `Spor`, `Kariyer`, `Sosyal Sorumluluk`) with automatic Turkish-safe slugs.
- **Clubs (`clubs`) & Club Reps (`club_reps`):** Student organizations linked to a campus (`campus_id`), optional Instagram/WhatsApp handoff URLs, `is_active` toggle, and many-to-many representative links in `club_reps`.

---

## 2. Database Relationships & Soft Deactivation

```text
campuses (id, name, slug)
   │  ON DELETE RESTRICT
   ▼
clubs (id, name, slug, description, campus_id, instagram_url, whatsapp_url, is_active)
   ├──▶ club_reps (user_id, club_id)  ◀── users (id, name, email, role)
   └──▶ posts / albums (ON DELETE RESTRICT — preserves club history)
```

- **Why soft deactivation (`is_active = false`) instead of deleting clubs?** Because `posts` and `albums` reference `clubs(id)` with `ON DELETE RESTRICT`. Deactivating hides a club and its events from public feeds without erasing historical events or photo albums.
- **Why a `club_reps` junction table?** A student can represent more than one club, and one club can have multiple reps. Composite PK `(user_id, club_id)` blocks duplicate links.
- **Auto role promotion:** Assigning a `student` to any club via `POST /api/admin/clubs/:clubId/reps` inserts the `ClubRep` row and automatically promotes the user from `'student'` to `'club_rep'`.

---

## 3. API Endpoints

| Endpoint | Method | Access | Purpose |
| --- | --- | --- | --- |
| `/api/campuses` | `GET` | Public | List the 3 predefined campuses (`name`, `slug`) |
| `/api/categories` | `GET` | Public | List all event/announcement categories |
| `/api/clubs` | `GET` | Public | List active clubs (`?campus=<slug>`) |
| `/api/clubs/:slug` | `GET` | Public | Active club profile, upcoming events (soonest first), past events (most recent first, with a link to the event's album when it has photos), announcements, photo albums |
| `/api/admin/categories` | `POST`, `PUT /:id`, `DELETE /:id` | `admin` | Category CRUD (`ON DELETE SET NULL` on existing posts) |
| `/api/admin/clubs` | `GET`, `POST`, `PUT /:id`, `DELETE /:id` | `admin` | Club management (`DELETE` blocked by `409` if club has posts/albums) |
| `/api/admin/clubs/:clubId/reps` | `POST`, `DELETE /:userId` | `admin` | Assign/remove club representatives (`club_reps`) |

---

## 4. Files & Responsibilities
- `server/src/models/{Campus,Category,Club,ClubRep}.js` — Schemas, URL validators (`instagram_url`, `whatsapp_url`), and associations
- `server/src/services/{campus,category,club,clubRep}Service.js` — Read-only campus queries, category CRUD, club queries + rep assignment/removal
- `server/src/controllers/{campus,category,club}Controller.js` — HTTP handlers + automatic slug generation for categories and clubs
- `server/src/routes/{campus,category,club,admin}Routes.js` — Public read endpoints + Admin CRUD routes
- `client/src/views/{ClubsView,ClubDetailView}.jsx` — Public club directory (campus filter from `components/FilterBar.jsx` with `showCategory={false}`, kept in the URL, e.g. `/clubs?campus=canik`) and club profile page (with Instagram/WhatsApp handoff links)
- `client/src/components/admin/{CategoryManager,ClubsManager}.jsx` — Categories: one field to add, **Yeniden adlandır** renames inside the row, **Sil** asks first (the posts keep working with no category, `SET NULL`); clubs as a table where **Düzenle** opens one window (react-bootstrap `Modal`) with the club form, the active switch, its reps and **Kulübü sil**

---

## 5. Edge Cases & Validation
- **Instagram/WhatsApp URLs:** Validated (`https?://` URL) at both `clubValidator.js` and `Club.js` so broken/JavaScript `javascript:` links cannot be stored.
- **Last club removed from a `club_rep`:** Removing a rep's last club assignment drops the row from `club_reps` and, if it was their last club, sets the user back to `student` so no rep rights are left behind.

---

## 6. 60-Second Oral-Exam Summary
- **Campuses are predefined and read-only (`Ballıca`, `Canik`, `Kavak`);** Categories and Clubs are managed in `/admin` with server-generated Turkish-safe slugs.
- **`club_reps` models a many-to-many relationship** (`PRIMARY KEY (user_id, club_id)`), and assigning a student promotes their role to `club_rep` in the same request. Admins cannot be reps (`400`), because only reps create content.
- **Clubs use `is_active` soft deactivation** paired with `ON DELETE RESTRICT` so historical events and albums are never accidentally lost.
