# 20-Day Plan: Campus Event Hub

Web Programming final project. Express + PostgreSQL + React/Bootstrap. Day 1 is Thu Nov 26, 2026 and Day 20 is Tue Dec 15, 2026. Built with Antigravity, one understood slice at a time.

## 1. The project in one paragraph

An event-first, multi-campus hub for Samsun University. The homepage shows what is happening soon across campuses, filterable by campus and category. Clubs publish events and announcements, an admin approves them, and past events live in photo albums. Instagram and WhatsApp stay where clubs already are; the hub links to them.

## 2. How the grade works

The criteria are: site map, visitor counter, online user count, announcement/news module, image gallery, admin panel with user authorization, CSRF, slugify, design/layout/effort, and Soru-Cevap. Soru-Cevap is the professor's **oral questions about your code**. It is not a website feature. So the real goal is: every rubric item works, and you can explain every line behind it.

## 3. Ground rules (read every morning)

1. **Plan before code.** Ask Antigravity for its approach and the files it will touch. Only then let it write.
2. **Small slices.** One feature per prompt, 1-3 files. Large generated chunks are hard to understand.
3. **Explain it back.** After each slice, write 3-5 lines in `NOTES.md`: what it does, why, and what breaks if you remove it. If you cannot explain a part, ask Antigravity to go line by line or to simplify it.
4. **Hand-write the risky core.** Retype or write yourself: the Turkish slugify function, auth middleware, the ownership check, and the CSRF validation.
5. **Commit after every working slice.** Main always runs. Message format: `day-05: csrf token endpoint + header check`.
6. **Few libraries.** For every package you install, be able to say why it is there.
7. **Morning oral check (10 minutes).** Explain yesterday's code out loud without looking at it.
8. **Parking lot.** New ideas go into `PARKING_LOT.md`, not into the code. Working beats elegant.

### Prompt templates for Antigravity

- Planning: "I'm building \[feature\]. Before writing code, explain your approach, list the files you will create or change, and say what could go wrong. Do not write code yet."
- Slice: "Implement only step \[X\] of that plan. Keep it simple and add short comments on the non-obvious lines."
- Understanding: "Explain what you just wrote line by line as if I must defend it to my professor. Then ask me three questions about it."
- Simplify: "This part is too complex for me to explain. Rewrite it in the simplest way that still works."

## 4. Tech and structure

- **Backend:** Express, `pg` (plain SQL), `express-session` + `connect-pg-simple`, `bcrypt`, `helmet`, `csrf-csrf`, `multer`, `express-validator`.
- **Frontend:** React (Vite), `react-router`, `react-bootstrap`.
- **Auth model:** cookie sessions (not JWT in localStorage), because CSRF protection only matters with cookie auth.
- **Express owns** sessions, roles, CSRF, slugs, counters and the sitemap. React is only the UI.
- **Folders:** `server/` (routes, middleware, db, utils), `client/` (pages, components), plus `schema.sql`, `NOTES.md`, `QA_PREP.md`, `PARKING_LOT.md`, `README.md`.

## 5. Database

| Table | Key columns |
| --- | --- |
| users | id, name, email, password\_hash, role (student / club\_rep / admin) |
| campuses | id, name, slug |
| clubs | id, name, slug, description, campus\_id, instagram\_url, whatsapp\_url, logo\_path, is\_active |
| club\_reps | user\_id, club\_id |
| categories | id, name, slug |
| posts | id, type (event / announcement), club\_id, author\_id, category\_id, campus\_id, title, slug (unique), body, starts\_at, venue, open\_to\_non\_members, status (draft / pending / published / rejected), reviewed\_by, rejection\_reason, created\_at |
| albums | id, club\_id, post\_id (nullable), title, slug |
| photos | id, album\_id, path, caption |
| saved\_events | user\_id, post\_id, created\_at (primary key: user\_id + post\_id, so an event cannot be saved twice) |
| visits | day, count |
| session | created by connect-pg-simple; last-seen data feeds the online-user count |

Status flow for posts: `draft -> pending -> published` or `rejected`.

## 6. Permission matrix

| Action | Visitor | Student | Club rep | Admin |
| --- | --- | --- | --- | --- |
| View published events, announcements, clubs, albums | yes | yes | yes | yes |
| Register / log in | yes | n/a | n/a | n/a |
| Create a post for own club | no | no | yes | yes |
| Edit own club's post | no | no | yes (own club only) | yes |
| Submit post for approval | no | no | yes | yes |
| Approve / reject post | no | no | no | yes |
| Upload photos to own club's album | no | no | yes (own club only) | yes |
| Manage clubs, campuses, categories | no | no | no | yes |
| Manage users and roles | no | no | no | yes |
| Save / unsave an event, view own saved list | no | yes | yes | yes |

Note: browsing is public, with no login needed. Any logged-in user can save events. Students browse, register and bookmark events; each user's saved list is private to them.

## 7. Rubric checklist

| Criterion | Where it lives | Done |
| --- | --- | --- |
| Site map | Express route `/sitemap.xml`, built from the database | \[ \] |
| Visitor counter | middleware + `visits` table, one count per visitor per day via cookie | \[ \] |
| Online user count | sessions seen in the last 5 minutes | \[ \] |
| Announcement/news module | Duyurular tab, `posts` with type = announcement | \[ \] |
| Image gallery | albums + photos, `multer` upload | \[ \] |
| Admin panel + authorization | `/admin`, role middleware, ownership check | \[ \] |
| CSRF | `csrf-csrf`, token in header on every state-changing request | \[ \] |
| Slugify | Turkish-safe util, unique suffix | \[ \] |
| Design, layout, effort | responsive Bootstrap, campus badges, real data | \[ \] |
| Soru-Cevap (oral) | `QA_PREP.md` + walkthroughs on Days 18-19 | \[ \] |

## 8. Day-by-day plan

Each day has a goal, tasks, an understanding check to write up in `NOTES.md`, and a definition of done.

### Day 1 - Thu Nov 26: Planning, schema, ground rules

**Goal:** a clear design before any app code.

**Tasks**

- Create the repo with `server/` and `client/`, plus `NOTES.md`, `QA_PREP.md`, `PARKING_LOT.md`.
- Write the permission matrix and rubric checklist (copy from this document and adjust).
- Write `schema.sql` from the tables above and run it on a local Postgres. Draw a simple ER diagram.
- Write the post status flow and the list of pages.
- Start `QA_PREP.md` with the seed questions from section 9.

**Understanding check:** explain each table and foreign key out loud. Why is there one `posts` table for both events and announcements? Why a separate `club_reps` table?

**Done when:** the schema runs without errors, the ER diagram exists, and the first commit is pushed.

### Day 2 - Fri Nov 27: Skeletons

**Goal:** both apps start and talk to each other.

**Tasks**

- Express app with a Postgres connection pool, a `/api/health` route and a seed script (campuses, categories, a few clubs).
- React (Vite) app with Bootstrap, a navbar, router with placeholder pages, and the API proxy.
- Environment variables in `.env` (not committed).

**Understanding check:** trace one request from the browser through the proxy to Express and the database. What does the middleware chain look like?

**Done when:** the React page shows data fetched from the database.

### Day 3 - Sat Nov 28: Authentication

**Goal:** users can register, log in and log out.

**Tasks**

- Register and login routes with validation, `bcrypt` hashing, sessions stored in Postgres.
- `/api/me` route so React can know who is logged in.
- Login and register pages.

**Understanding check:** what is in the session cookie? Where is the session data stored? Why `bcrypt` and not a plain hash?

**Done when:** you can register, log in, refresh the page and stay logged in, then log out.

### Day 4 - Sun Nov 29: Roles and ownership

**Goal:** the permission matrix is enforced on the server.

**Tasks**

- Write `requireLogin`, `requireRole(...)` and `requireClubOwnership` middleware yourself.
- Protect routes in React as well, but remember the server is what really enforces it.
- Test each row of the permission matrix by hand and note the result.

**Understanding check:** why is hiding a button in React not security? How does `requireClubOwnership` find out which club a post belongs to?

**Done when:** a rep from club A is refused when touching club B's data, and an admin is not.

### Day 5 - Mon Nov 30: CSRF

**Goal:** every state-changing request needs a valid token.

**Tasks**

- Set up `csrf-csrf` (double-submit pattern), a `GET /api/csrf-token` route, and a React helper that adds `X-CSRF-Token` and `credentials: 'include'` to POST/PUT/DELETE.
- Check the library's current docs for setup details, since APIs change.
- Test that a request without the token returns 403.

**Understanding check:** explain a CSRF attack in your own words. Why does the attacker's site fail to forge the token? Why would JWT in localStorage not have this problem, and why did we avoid it anyway?

**Done when:** login and every write route fail without the token and pass with it.

### Day 6 - Tue Dec 1: Campuses and clubs

**Goal:** admin manages the structural data.

**Tasks**

- Admin CRUD for campuses, categories and clubs, and a way to assign reps to clubs.
- Seed real club names and links.
- Public clubs list page.

**Understanding check:** what happens to posts if a club is deactivated? What constraint did you choose and why?

**Done when:** an admin can create a club and assign a rep who can then log in and see it.

### Day 7 - Wed Dec 2: Slugify and creating posts

**Goal:** reps can create events and announcements; slugs work.

**Tasks**

- Write the slug util by hand: lowercase, map `ı ş ğ ü ö ç İ` correctly, remove punctuation, collapse dashes, add a numeric suffix if the slug exists. Write a few tests.
- Create-post form (title, body, date, venue, campus, category, open to non-members). New posts are saved as `pending` when submitted.

**Understanding check:** walk through the slug of "Yapay Zeka Çalıştayı: Işık & Gölge!". What happens with two posts with the same title?

**Done when:** tests pass and a rep-created post appears in the database as `pending` with a correct slug.

### Day 8 - Thu Dec 3: Approval flow

**Goal:** admin controls what gets published.

**Tasks**

- Admin queue of pending posts with approve and reject (with a reason).
- Reps can see their own posts and statuses, and edit only their own club's posts.
- Editing a published post sends it back to `pending` (decide and note this).

**Understanding check:** draw the status flow. Which role can make each transition, and where in the code is that checked?

**Done when:** a post goes from draft to published through the full flow, and a rep cannot approve their own post.

### Day 9 - Fri Dec 4: Homepage and event pages

**Goal:** the public-facing core is usable.

**Tasks**

- Homepage: upcoming published events, sorted by date, with campus and category filters and campus badges.
- Event detail page at `/events/:slug` with the club link and Instagram/WhatsApp handoff.

**Understanding check:** show the SQL query behind the homepage. How do the filters change it? Why query by slug and not id?

**Done when:** filtering by campus and category works, and each card links to its slug page.

### Day 10 - Sat Dec 5: Duyurular and club pages (checkpoint)

**Goal:** announcements and club pages complete the public site.

**Tasks**

- Duyurular tab at `/announcements` and `/announcements/:slug`, plus a small "latest announcements" strip on the homepage.
- Club detail page with its upcoming events and announcements.
- **Checkpoint:** can you demo the full main flow end to end (rep creates, admin approves, visitor sees)?

**Understanding check:** how does one table serve both events and announcements? What would change if they were separate tables?

**Done when:** the checkpoint demo works. If it does not, use Day 11 to catch up and drop something from the cut list in section 10.

### Day 11 - Sun Dec 6: Image gallery

**Goal:** clubs can show past events in photo albums.

**Tasks**

- Albums and photos tables in use; `multer` upload with file-type and size limits and safe file names.
- Album pages and a gallery view on club pages; only the owning rep or admin can upload.

**Understanding check:** what stops someone from uploading a script instead of an image? Where are files stored, and what is saved in the database?

**Done when:** a rep can upload photos to their club's album and visitors can see them.

### Day 12 - Mon Dec 7: Saved events, counters and sitemap

**Goal:** the remaining rubric items, plus the student bookmark feature.

**Tasks**

- Visitor counter: middleware sets a cookie once per day per visitor and increments `visits`; show the total in the footer.
- Online users: count sessions active in the last 5 minutes (a small heartbeat or last-seen update).
- `/sitemap.xml`: campuses, categories, clubs and published posts, built from the database.

* Saved events: use the `saved_events` table, with save and unsave routes (login required, CSRF-protected).
* Save/unsave button on event cards and event pages; logged-out visitors are sent to the login page.
* A "Saved events" page listing the logged-in user's saved events, soonest first.

**Understanding check:** how accurate is each counter, and what are the limits? What are the edge cases (bots, shared devices, cookie deletion)?

**Understanding check (saved events):** why does `saved_events` use a composite primary key? What happens if the same event is saved twice? Why must the server take the user id from the session and not from the request body?

**Also done when:** a student can save and unsave an event, and each user's saved list shows only their own events.

**Done when:** the numbers change when you open the site in different browsers, and the sitemap lists real URLs.

### Day 13 - Tue Dec 8: Admin panel

**Goal:** a complete admin area.

**Tasks**

- Admin dashboard with counts (pending posts, users, clubs, visits).
- User list with role changes and club-rep assignment.
- A clearly different admin layout.

**Understanding check:** what stops an admin from accidentally removing the last admin? What did you decide?

**Done when:** every admin action in the permission matrix has a UI.

### Day 14 - Wed Dec 9: Design polish

**Goal:** it looks finished.

**Tasks**

- Responsive layout on phone and laptop, consistent cards and campus badges, empty states, loading and error messages, a clear navbar.
- Do not add new features today.

**Understanding check:** how does the layout change on a small screen? Which Bootstrap classes are responsible?

**Done when:** every page looks good on a phone-sized window.

### Day 15 - Thu Dec 10: Buffer and feature freeze

**Goal:** catch up, then stop adding features.

**Tasks**

- Finish anything unfinished from earlier days. Use the cut list in section 10 if needed.
- Finish any saved-events work left over from Day 12.
- **Feature freeze at the end of the day.** After this, only bug fixes and polish.

**Done when:** every rubric item has at least a basic working version.

### Day 16 - Fri Dec 11: Real data

**Goal:** the demo looks like a real university platform.

**Tasks**

- Enter real clubs, real campuses, realistic events and announcements.
- Use your own photos, or get permission before using a club's images.
- Create demo accounts: one student, one rep, one admin.

**Done when:** a new visitor would find the site believable and useful.

### Day 17 - Sat Dec 12: Full rubric test

**Goal:** prove every item works.

**Tasks**

- Go through the rubric checklist and test each item deliberately, including failures (no CSRF token, wrong role, other club's post, bad upload).
- Fix bugs, improve error messages, and check that nothing crashes on bad input.

**Done when:** every row in the rubric checklist is ticked.

### Day 18 - Sun Dec 13: Code walkthrough 1

**Goal:** explain the security core without help.

**Tasks**

- Walk through, out loud and file by file: sessions and auth, role and ownership middleware, CSRF, and password hashing.
- Fix or simplify anything you cannot explain.
- Practice "live change" requests: add a new role, change the approval rule, find where the session is checked.

**Done when:** you can explain each of those files for two minutes without notes.

### Day 19 - Mon Dec 14: Code walkthrough 2 and mock oral

**Goal:** explain the rest and test yourself.

**Tasks**

- Walk through slugify, posts and the approval flow, gallery uploads, counters and sitemap, and the database schema.
- Mock oral exam: have a friend ask you questions from `QA_PREP.md` plus questions of their own, and ask them to point at random files and say "explain this."
- Note the weak spots and re-study them.

**Done when:** you can answer the section 9 questions in your own words.

### Day 20 - Tue Dec 15: Final rehearsal and submission

**Goal:** be ready to submit and present.

**Tasks**

- Run the full demo script once from a clean database.
- Finish the README (setup steps, accounts, folder structure), export the database dump, and make a clean copy.
- Final run-through of the oral questions.

**Done when:** the project runs from scratch using only the README.

## 9. Questions to prepare answers for (`QA_PREP.md`)

- How does a login session work, and where is it stored?
- Why `bcrypt` instead of a plain or SHA hash?
- What is CSRF, and how does your token check stop it?
- Why cookie sessions rather than JWT here?
- How does your slug function handle `ı`, `ş` or duplicate titles?
- How do you stop a rep from editing another club's posts?
- Why is hiding a button in React not enough?
- How does the post approval flow work, and who can do each step?
- How do you count visitors and online users, and how accurate is it?
- What stops someone uploading a malicious file?
- Why one `posts` table for events and announcements?
- How is the sitemap generated?
- If I ask you to add a new role or change a rule right now, where would you do it?

## 10. Cut list (if you fall behind)

Cut in this order, and keep every rubric item working at a basic level:

1. Polish on the saved-events page (keep the save button and the saved list)
2. Admin dashboard statistics (keep the user and approval tools)
3. Rejection reasons and post-edit re-approval rules
4. Extra filters on the homepage
5. Design extras (keep responsive layout and campus badges)

Never cut: auth, roles and ownership, CSRF, slugify, news module, gallery, counters, sitemap, and the oral preparation days.

## 11. Daily rhythm

1. Morning: 10-minute oral check on yesterday's code.
2. Plan the day's slice with Antigravity (plan first, no code).
3. Build in small slices, explaining and committing after each.
4. Evening: update `NOTES.md` and `QA_PREP.md`, and write tomorrow's first task.
