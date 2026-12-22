# 06 — Events, Announcements & Approval Flow

## 1. Overview (What & Why)
Events and announcements live in **one shared `posts` table**, differentiated by `type` (`'event'` vs. `'announcement'`), because both share the same author, club ownership, category/campus filters, URL slug rules, and admin moderation queue:
- **Events (`type = 'event'`)** include `starts_at`, `venue`, and `open_to_non_members` and show on `/` and `/events/:slug`.
- **Announcements (`type = 'announcement'`)** leave `starts_at` and `venue` as `NULL`, allow optional campus (`Belirli bir kampüs yok`), and show on `/announcements`, `/announcements/:slug`, and the homepage "Latest Announcements" strip.

---

## 2. Status Flow & Roles

```text
  [draft] ──(submit: owning club_rep)──▶ [pending]
                                                      │
         ┌──(approve: admin only)─────────────────────┼──(reject with reason >= 5 chars: admin only)──┐
         ▼                                                                                            ▼
    [published]                                                                                  [rejected]
         │                                                                                            │
         └──────────────(edit: owning club_rep)──▶ [pending] ◀──(edit/resubmit)──────────────┘
```

- **Why does editing a `published` post return it to `pending`?** So a club rep cannot get an innocent post approved and then silently alter it to unapproved content without re-review (`reviewed_by` and `rejection_reason` are cleared when reset to `pending`).
- **Why can a rep NOT approve their own post?** Approval/rejection endpoints live under `/api/admin/posts/*` protected by `requireRole('admin')`, plus `WHERE status = 'pending'` in SQL/Sequelize.

---

## 3. API Endpoints

| Endpoint | Method | Role / Guard | Purpose |
| --- | --- | --- | --- |
| `/api/events` | `GET` | Public | Upcoming published events from active clubs (`?campus=`, `?category=`) |
| `/api/events/:slug` | `GET` | Public | Published event detail by slug |
| `/api/announcements` | `GET` | Public | Published announcements (`?campus=`, `?category=`, `?limit=`) |
| `/api/announcements/:slug` | `GET` | Public | Published announcement detail by slug |
| `/api/rep/posts` | `GET` | `club_rep` | All posts (`draft`, `pending`, `published`, `rejected`) for caller's managed clubs |
| `/api/posts` | `POST` | `requireClubOwnership(getClubIdFromBody)` | Create post as `draft` or `pending` |
| `/api/posts/:postId` | `PUT` | `requireClubOwnership(getClubIdFromPostParam)` | Update post; editing `published` post forces `status = 'pending'` |
| `/api/posts/:postId/submit` | `POST` | `requireClubOwnership(getClubIdFromPostParam)` | Submit a `draft` or `rejected` post into `pending` |
| `/api/admin/posts` | `GET` | `admin` | Approval queue: pending posts, oldest first |
| `/api/admin/pending-count` | `GET` | `admin` | `{ count }` of pending posts, the number on the admin bar |
| `/api/admin/posts/:postId/approve` | `POST` | `admin` | Transition `pending → published` and set `reviewed_by` |
| `/api/admin/posts/:postId/reject` | `POST` | `admin` | Transition `pending → rejected`, save `rejection_reason` + `reviewed_by` |

---

## 4. Files & Responsibilities
- `server/src/models/Post.js` — Columns (`NOT NULL`, unique `slug`, foreign keys) and composite indexes (`idx_posts_public_events`, `idx_posts_club_status`, `idx_posts_status_created`)
- `server/src/services/postService.js` — Queries for public feeds, rep lists, moderation queue, and approve/reject updates
- `server/src/controllers/postController.js` — Public handlers, rep create/edit/submit, admin approve/reject
- `server/src/middleware/validators/postValidator.js` — Validation rules for creating, updating, filtering, and rejecting posts (`reason` 5–500 chars)
- `server/src/routes/{event,announcement,post,rep,admin}Routes.js` — Mounted resource routers
- `client/src/views/{HomeView,EventDetailView,AnnouncementsView,AnnouncementDetailView,RepPanelView}.jsx` — Public feeds/details & Club Panel host (the home and announcements pages use `components/FilterBar.jsx` for the campus/category filter, kept in the URL as `?campus=` and `?category=`)
- `client/src/components/{AnnouncementCard,ClubSocialLinks}.jsx` — The announcement card shared by the announcements page, home page and club page; and the club's Instagram/WhatsApp buttons shared by the event, announcement, club and clubs pages
- `client/src/components/rep/{CreatePostForm,RepPostsList}.jsx` — The post list (three short steps explain the flow, a status filter with counts; posts that need the rep come first: rejected, then drafts, then pending, then published; each row shows only the title, type, status, rejection reason and buttons, with the club name only for reps of more than one club; **Yayında gör** opens a published post's public page), and the create/edit form that `RepPanelView` opens in a window (`Modal`; order: type, title and text, event date and venue, campus, category, and the club only for reps of more than one club)
- `client/src/components/admin/ApprovalQueue.jsx` — Admin queue: a table of pending posts; **İncele** opens one post in a window with **Onayla ve yayınla** and **Reddet** (which then asks for the reason the rep will see); both ask "Emin misiniz?" before sending

---

## 5. Edge Cases & Validation
- **Upcoming vs. past on public feeds:** `/api/events` shows upcoming published events (`starts_at >= NOW()`) sorted soonest-first and excludes posts belonging to inactive clubs (`clubs.is_active = false`). Past events (`starts_at < NOW()`) leave the home page but stay reachable: each club page lists them under **Geçmiş Etkinlikler** (`findPastPublishedEventsByClubId` in `postService.js`, newest first), and `/events/:slug` still opens them with a "Geçmiş etkinlik" badge.
- **Separate tables vs. one `posts` table:** Splitting into separate `events` and `announcements` tables would duplicate foreign keys, approval endpoints, slug tables, and admin queues. One table avoids duplicating moderation logic.

---

## 6. 60-Second Oral-Exam Summary
- **One `posts` table stores both events and announcements** using `type`, avoiding duplicate moderation workflows while leaving `starts_at`/`venue` `NULL` for announcements.
- **State transitions are strictly enforced on Express:** owning `club_rep` can write `draft` or submit `pending`; only `admin` can move `pending → published/rejected`; editing a published post returns it to `pending`.
- **Deactivated clubs automatically disappear from public feeds** (`WHERE clubs.is_active = true`) while keeping database history intact.
