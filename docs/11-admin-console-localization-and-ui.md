# 11 — Admin Console, Localization & UI Design

## 1. Overview (What & Why)
The frontend uses React 19 + Bootstrap (`react-bootstrap`) with custom UX polish focused on clarity, mobile responsiveness, and Turkish-first usability:
- **Separate Admin Console (`/admin`):** Switches out of the public `Navbar`/`Footer` shell into a dedicated dark-sidebar workspace (`AdminView.jsx` + `AdminView.css`), lazy-loaded via `React.lazy()`.
- **Turkish-First Bilingual UI (`TR` / `EN`):** Plain React Context (`LanguageContext.jsx`) + `{ tr, en }` dictionary (`translations.js`)—no heavy external i18n dependency.
- **Admin UX:** Plain dropdowns (`<Form.Select>`) for assigning clubs and reps, contextual role action buttons, collapsible forms, and read-only predefined campuses.

---

## 2. Admin Console Features & Safeguards

### Last-Admin & Self-Demotion Protection (`userService.updateUserRoleByAdmin`)
`PATCH /api/admin/users/:userId/role` checks three things in order:
1. Blocks self-demotion (`Number(targetUserId) === Number(actorUserId) && nextRole !== 'admin'` → `400`).
2. Loads the target with `User.findByPk` (`404` if missing). If the target is an admin being demoted, `User.count({ where: { role: 'admin' } })` must be more than 1, otherwise `409` (the last admin cannot be removed).
3. Saves the new role; when it is `'student'`, removes all their `ClubRep` rows (`ClubRep.destroy`), then returns the user with their clubs (`target.getClubs()`).

### Contextual Role Buttons & Dropdowns
- **`UsersManager.jsx` (`Kullanıcılar & Roller`):**
  - New accounts always register as `'student'`, so student rows never show a redundant "Assign Student" selector—they display an `Öğrenci` badge and **`Yönetici Yap`** (`Make Admin`), while assigning any club automatically promotes them to `club_rep`.
  - `club_rep` rows show **`Yönetici Yap`** and **`Öğrenciye Döndür`** (`Return to Student`); non-self `admin` rows show **`Öğrenciye Döndür`**.
  - Includes live user search (name/email), role filter pills, and a **`<Form.Select>`** dropdown listing the clubs to assign.
- **`ClubsManager.jsx` (`Kulüpler & Temsilciler`):**
  - Club search box + campus filter pills, collapsible **Yeni Kulüp Ekle** form, 1-click campus pill selector, and a **`<Form.Select>`** dropdown listing users (name, email, role) when assigning reps.

---

## 3. Turkish-First Localization (`TR` / `EN`)
- **`client/src/i18n/LanguageContext.jsx`:**
  - Defaults to `'tr'` (`localStorage` key `'campus_hub_lang'`), syncs `document.documentElement.lang` (`tr` / `en`) and `document.title`, and provides `{ lang, locale, setLang, toggleLang, t }`.
  - Language toggle buttons in both `Navbar.jsx` and `AdminView.jsx` show the active short code (**`TR`** or **`EN`**) and switch immediately on click.
  - Internal backend enums (`role`, `status`, `type`) remain English cleanly in API traffic and translate only at display time.

---

## 4. Responsive Layout & Performance
- **Navbar (`Navbar.jsx`, `app.css`):** `<BootstrapNavbar expand="md">` collapses below `768px`, auto-closes on navigation, marks active links with `aria-current="page"` (left border on mobile, underline on desktop), and provides a `"Skip to main content"` accessibility link.
- **Mobile grids & overflow (`app.css`, `AdminView.css`):** Cards scale `1 → 2 → 3` columns (`xs={1} md={2} lg={3}`); `.card-title, .card-text { overflow-wrap: anywhere; }` prevents long Turkish titles/URLs from stretching 375px viewports; Admin Console moves from a horizontal nav strip to a fixed `250px` sidebar at `lg` (`992px+`) with `.admin-console-main { min-width: 0; overflow-x: clip; }`.
- **Code Splitting (`App.jsx`):** `AdminView` and `RepPanelView` load via `React.lazy()` + `<Suspense>` so regular students do not download admin/rep code, and gallery photos use `loading="lazy"`.

---

## 5. Files & Responsibilities
- `client/src/i18n/{translations.js,LanguageContext.jsx}` — Turkish-first `{ tr, en }` dictionary and Context hook
- `client/src/views/{AdminView.jsx,AdminView.css}` — Dedicated Admin layout, Overview cards, read-only `Kampüsler` tab
- `client/src/components/admin/{UsersManager,ClubsManager,ApprovalQueue,StructureManager}.jsx` — Admin management widgets
- `client/src/styles/app.css` — Responsive typography, focus rings, active nav indicator, card hover animations
- `client/src/App.jsx` — Lazy chunks for `AdminView`/`RepPanelView`, `<Route path="*">` 404 fallback
- `server/src/services/userService.js` & `controllers/userController.js` — Role updates with the self-demotion and last-admin checks

---

## 6. 60-Second Oral-Exam Summary
- **The last admin cannot be demoted:** `updateUserRoleByAdmin` counts the admins with `User.count` and answers `409` if the target is the only one; admins also cannot demote themselves (`400`).
- **Turkish-first i18n uses one tiny React Context + dictionary (`TR` / `EN`)** while backend API contracts stay clean English enums.
- **`AdminView` and `RepPanelView` are code-split via `React.lazy()`**, Bootstrap handles responsive breakpoints (`md` navbar, `lg` admin sidebar).
