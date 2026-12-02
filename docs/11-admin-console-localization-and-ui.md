# 11 — Admin Console, Localization & UI Design

## 1. Overview (What & Why)
The frontend uses React 19 + Bootstrap (`react-bootstrap`) with custom UX polish focused on clarity, mobile responsiveness, and Turkish-first usability:
- **Separate Admin Console (`/admin`):** Switches out of the public `Navbar`/`Footer` shell into a dedicated dark-sidebar workspace (`AdminView.jsx` + `AdminView.css`), lazy-loaded via `React.lazy()`.
- **Turkish-First Bilingual UI (`TR` / `EN`):** Plain React Context (`LanguageContext.jsx`) + `{ tr, en }` dictionary (`translations.js`)—no heavy external i18n dependency.
- **Admin UX Overhaul:** Searchable pickers (`SearchableSelect.jsx`) without native `<select>` arrows, contextual role action buttons, collapsible forms, and read-only predefined campuses.

---

## 2. Admin Console Features & Safeguards

### Last-Admin & Self-Demotion Protection (`userService.updateUserRoleByAdmin`)
`PATCH /api/admin/users/:userId/role` protects admin integrity inside a PostgreSQL transaction:
1. Blocks self-demotion (`Number(targetUserId) === Number(actorUserId) && nextRole !== 'admin'` → `400`).
2. Acquires row locks (`lock: transaction.LOCK.UPDATE` → `SELECT ... FOR UPDATE`) on all `'admin'` rows and the target user so two concurrent requests cannot demote the last remaining administrator simultaneously (`409`).
3. When demoting a user to `'student'`, automatically removes all their `ClubRep` entries (`ClubRep.destroy`).

### Contextual Role Buttons & Searchable Pickers (Zero `<Form.Select>` Arrows)
- **`UsersManager.jsx` (`Kullanıcılar & Roller`):**
  - New accounts always register as `'student'`, so student rows never show a redundant "Assign Student" selector—they display an `Öğrenci` badge and **`Yönetici Yap`** (`Make Admin`), while assigning any club automatically promotes them to `club_rep`.
  - `club_rep` rows show **`Yönetici Yap`** and **`Öğrenciye Döndür`** (`Return to Student`); non-self `admin` rows show **`Öğrenciye Döndür`**.
  - Includes live user search (name/email), role filter pills, and **`SearchableSelect`** for searching/assigning clubs.
- **`ClubsManager.jsx` (`Kulüpler & Temsilciler`):**
  - Club search box + campus filter pills, collapsible **Yeni Kulüp Ekle** form, 1-click campus pill selector (no dropdown arrow), and **`SearchableSelect`** for searching users by name or email when assigning reps.
- **`SearchableSelect.jsx`:**
  - Uses `<Form.Control type="search">` + `.toLocaleLowerCase('tr-TR')` filtering + inline `<ListGroup>` rendered in normal flow (avoiding clipping inside `.table-responsive` and eliminating native `<select>` arrows).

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
- `client/src/components/admin/{SearchableSelect,UsersManager,ClubsManager,ApprovalQueue,StructureManager}.jsx` — Admin management widgets
- `client/src/styles/app.css` — Responsive typography, focus rings, active nav indicator, card hover animations
- `client/src/App.jsx` — Lazy chunks for `AdminView`/`RepPanelView`, `<Route path="*">` 404 fallback
- `server/src/services/userService.js` & `controllers/userController.js` — Transactional row-locked role updates

---

## 6. 60-Second Oral-Exam Summary
- **Concurrent last-admin demotion is impossible** because `updateUserRoleByAdmin` runs inside a PostgreSQL transaction using `SELECT ... FOR UPDATE` (`LOCK.UPDATE`) and blocks self-demotion.
- **Turkish-first i18n uses one tiny React Context + dictionary (`TR` / `EN`)** while backend API contracts stay clean English enums.
- **`AdminView` and `RepPanelView` are code-split via `React.lazy()`**, Bootstrap handles responsive breakpoints (`md` navbar, `lg` admin sidebar), and `SearchableSelect` replaces clunky `<select>` dropdowns in Admin lists.
