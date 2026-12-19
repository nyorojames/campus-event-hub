# 11 — Admin Pages, Localization & UI Design

## 1. Overview (What & Why)
The frontend uses React 19 + Bootstrap (`react-bootstrap`) with custom UX polish focused on clarity, mobile responsiveness, and Turkish-first usability:
- **No separate admin console:** An admin uses the same `Navbar` and `Footer` as everyone, but sees only management pages. The public links (Etkinlikler, Duyurular, Kulüpler) are hidden for admins; instead a second bar under the navbar (`AdminBar.jsx`) lists their four pages.
- **Reps only manage too:** a club rep's menu has only **Kulüp Paneli** (the public links are hidden, as for admins), and `/` and the logo take them to `/rep`, so the panel is their first page after login. The panel lists only their own clubs' posts and albums.
- **Turkish-First Bilingual UI (`TR` / `EN`):** Plain React Context (`LanguageContext.jsx`) + `{ tr, en }` dictionary (`translations.js`)—no heavy external i18n dependency.
- **Only what the admin acts on:** no count cards, no slugs, and no read-only campus table. The approval queue shows pending posts only.
- **Admins don't create content:** posts and photo albums belong to club reps. The admin approves or rejects posts but cannot create, edit or upload; the server enforces this in `requireClubOwnership` (`403` for admins) and `requireRole('club_rep')` on `/api/rep/*`.

---

## 2. Admin Pages & Safeguards

### The admin bar (`client/src/partials/AdminBar.jsx`)
| Link | Route | What the admin does there |
| --- | --- | --- |
| Onay Kuyruğu (yellow number) | `/admin/approval` | Approve or reject pending posts |
| Kulüpler & Temsilciler | `/admin/clubs` | Add, edit, hide and delete clubs; assign and remove reps |
| Kullanıcılar | `/admin/users` | Search users by name and change their role |
| Kategoriler | `/admin/categories` | Add, rename and delete categories |

- `/admin` and `/` both redirect an admin to `/admin/approval`, so that is the first page after login. The logo links there too.
- Public pages are only hidden from the menu, not blocked: they are public, so an admin or rep can still open them by URL, from the footer, or with **Yayında gör** in the club panel.
- The yellow number comes from `GET /api/admin/pending-count`. `App.jsx` asks for it whenever the admin opens a page, and `ApprovalQueue` asks again right after an approve or reject.
- Every `/admin/...` route is wrapped in `<ProtectedRoute allowedRoles={["admin"]}>`, and every `/api/admin` route uses `requireLogin, requireRole('admin')`.

### Last-Admin & Self-Demotion Protection (`userService.updateUserRoleByAdmin`)
`PATCH /api/admin/users/:userId/role` checks three things in order:
1. Blocks self-demotion (`Number(targetUserId) === Number(actorUserId) && nextRole !== 'admin'` → `400`).
2. Loads the target with `User.findByPk` (`404` if missing). If the target is an admin being demoted, `User.count({ where: { role: 'admin' } })` must be more than 1, otherwise `409` (the last admin cannot be removed).
3. Saves the new role and removes all their `ClubRep` rows (`ClubRep.destroy`), then returns the user with their clubs (`target.getClubs()`).

The validator only accepts `'student'` or `'admin'`. Nobody is made `club_rep` here: a user becomes a rep when assigned to a club, and goes back to student when their last club is removed.

### The admin pages
- **`ApprovalQueue.jsx` (`Onay Kuyruğu`):** three short steps explain the flow, then a table of pending posts (oldest first). **İncele** opens the whole post in a window with two choices: **Onayla ve yayınla** (`published`) or **Reddet**. Reddet only then shows the reason box (5–500 characters) and **Reddet ve geri gönder**; the rep sees the reason in the club panel. Both final buttons first ask "Emin misiniz?" with `window.confirm` (like the delete buttons); Cancel sends nothing. The address bar stays the same because the decision is a background `POST` (`/api/admin/posts/:postId/approve` or `/reject`) sent by `apiFetch`; DevTools → Network shows it.
- **`UsersManager.jsx` (`Kullanıcılar`):** a search box (by name, in the browser with Turkish lower-casing, no request), a role dropdown and a short table (name, role, **Yönet**). **Yönet** opens a window with the email, the role, a rep's clubs and the one role change that fits: students get **`Yönetici Yap`**, reps and other admins get **`Öğrenciye Döndür`**, and your own account only shows a note. Both buttons first ask "Emin misiniz?" with `window.confirm` (like approve, reject and delete); Cancel sends nothing.
- **`ClubsManager.jsx` (`Kulüpler & Temsilciler`):** a table (club + campus, reps, status, **Düzenle**). **Düzenle** opens one window with the club form, the **Aktif** switch (hides the club from public pages), the reps (**Çıkar** / **Temsilci ata**) and **Kulübü sil** (asks first). A new club stays open in the window so reps can be assigned right away. All its requests go through one helper, `runRequest`.
- **`CategoryManager.jsx` (`Kategoriler`):** one field and **Kategori Ekle** at the top; **Yeniden adlandır** turns the row into a field with **Kaydet** / **İptal**; **Sil** asks first.
- In the club window, adding or removing a rep is saved at once (the hint says so); **Değişiklikleri kaydet** only saves the club's own fields.
- **Club panel (`/rep`):** three short steps explain draft → approval → published; a status filter shows how many posts are in each status, and the list puts rejected posts and drafts first, since they need the rep. Published posts and albums get **Yayında gör** (its tooltip says it opens the page students see). A rep of one club never picks a club in the forms; the club field only appears for reps of more than one club. The posts list comes first; **+ Yeni Etkinlik / Duyuru** and **Düzenle** open `CreatePostForm` in a window. Albums work the same way: **+ Yeni Albüm** shows the album form, and each album's upload form opens with its own **Fotoğraf ekle** button. Deleting an album or photo asks first.

---

## 3. Turkish-First Localization (`TR` / `EN`)
- **`client/src/i18n/LanguageContext.jsx`:**
  - Defaults to `'tr'` (`localStorage` key `'campus_hub_lang'`), syncs `document.documentElement.lang` (`tr` / `en`) and `document.title`, and provides `{ lang, locale, setLang, toggleLang, t }`.
  - The language button in `Navbar.jsx` shows the active short code (**`TR`** or **`EN`**) and switches immediately on click.
  - Internal backend enums (`role`, `status`, `type`) remain English cleanly in API traffic and translate only at display time.

---

## 4. Responsive Layout & Performance
- **Navbar (`Navbar.jsx`, `app.css`):** `<BootstrapNavbar expand="md">` collapses below `768px`, auto-closes on navigation, marks active links with `aria-current="page"` (left border on mobile, underline on desktop), and provides a `"Skip to main content"` accessibility link.
- **Admin bar (`.admin-bar` in `app.css`):** a light strip whose links wrap onto a second line on small screens; the open page is underlined in blue.
- **Mobile grids & overflow (`app.css`):** Cards scale `1 → 2 → 3` columns (`xs={1} md={2} lg={3}`); `.card-title, .card-text { overflow-wrap: anywhere; }` prevents long Turkish titles/URLs from stretching 375px viewports.
- **Images:** gallery photos use `loading="lazy"`, so the browser downloads them only when they scroll into view.

---

## 5. Files & Responsibilities
- `client/src/i18n/{translations.js,LanguageContext.jsx}` — Turkish-first `{ tr, en }` dictionary and Context hook
- `client/src/partials/AdminBar.jsx` — The admin bar under the navbar (admins only)
- `client/src/views/AdminView.jsx` — The four admin pages (`section` prop). Each page loads only its own lists (`LISTS_BY_SECTION`): Kulüpler loads campuses, clubs and users; Kullanıcılar loads users; Kategoriler loads categories; Onay Kuyruğu loads nothing here, because `ApprovalQueue` fetches its own posts. `App.jsx` gives each page its own instance (`key={section}`), so switching pages loads fresh data
- `client/src/components/admin/{ApprovalQueue,ClubsManager,UsersManager,CategoryManager}.jsx` — One component per admin page
- `client/src/styles/app.css` — Responsive typography, focus rings, active nav indicator, admin bar, card hover animations
- `client/src/App.jsx` — Routes (including `/admin/...`), the pending count for the admin bar, `<Route path="*">` 404 fallback
- `server/src/services/userService.js` & `controllers/userController.js` — Role updates with the self-demotion and last-admin checks

---

## 6. 60-Second Oral-Exam Summary
- **No separate admin layout:** admins get the same navbar without the public links, plus an admin bar with four links; each admin page is an ordinary route protected by `ProtectedRoute` on the client and `requireRole('admin')` on the server.
- **The last admin cannot be demoted:** `updateUserRoleByAdmin` counts the admins with `User.count` and answers `409` if the target is the only one; admins also cannot demote themselves (`400`).
- **Turkish-first i18n uses one tiny React Context + dictionary (`TR` / `EN`)** while backend API contracts stay clean English enums.
