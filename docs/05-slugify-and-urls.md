# 05 — Slugify & Clean URLs

## 1. Overview (What & Why)
Public entities in Campus Event Hub (`categories`, `clubs`, `posts`, and `albums`) use readable URL **slugs** (`/events/ballica-bahar-hackathonu-2026`, `/clubs/yazilim-ve-teknoloji-toplulugu`) instead of raw database numbers (`/events/42`):
- **Human-readable & shareable** in campus social chats and search results.
- **Auto-generated server-side** so admins and club reps never have to manually invent URL slugs—only type a Turkish or English title/name.

---

## 2. How Turkish Slugification Works (`server/src/utils/slugify.js`)

### Step-by-Step Transformation
Example input: `"Yapay Zeka Çalıştayı: Işık & Gölge!"`
1. **Map Turkish letters *before* lowercasing:** JavaScript's `.toLowerCase()` converts uppercase dotted `İ` into `'i\u0307'` (an `i` plus a combining dot-above), leaving unwanted combining artifacts. We map `ç Ç ğ Ğ ı I İ i ö Ö ş Ş ü Ü` to ASCII (`c`, `g`, `i`, `o`, `s`, `u`) first via `TURKISH_CHAR_MAP`.
   - Result: `"Yapay Zeka Calistayi: isik & Golge!"`
2. **Lowercase & strip remaining diacritics:** `.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')`
3. **Collapse punctuation/whitespace to `-` & trim edges:** `.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')`
4. **Cap length at 80 chars** without trailing `-`, and **fall back to `'post'`** if the title had only punctuation/symbols.
   - Result: **`"yapay-zeka-calistayi-isik-golge"`**

### Handling Duplicate Titles (`generateUniqueSlug`)
- `generateUniqueSlug(title, slugExists, { fallback })` checks `slugExists(base)` (queries PostgreSQL via Sequelize: `categorySlugExists`, `clubSlugExists`, `postSlugExists`, `albumSlugExists`).
- If `base` is taken, it tests `base-2`, `base-3`, ... until finding an unused slug.
- **Update behavior:** A slug is made once, when the item is created, and never changes. Editing a category, club or post only changes its name or title, so shared links and bookmarks keep working. The server never accepts a slug typed by a user.

---

## 3. Where Slugs Are Used

| Resource | Public URL Pattern | Auto-Generated On Create? | Lookup Method |
| --- | --- | --- | --- |
| Post (Event) | `/events/:slug` | Yes (`postController.addPost`) | `GET /api/events/:slug` |
| Post (Announcement) | `/announcements/:slug` | Yes (`postController.addPost`) | `GET /api/announcements/:slug` |
| Club | `/clubs/:slug` | Yes (`clubController.addClub`) | `GET /api/clubs/:slug` |
| Album | `/albums/:slug` | Yes (`albumController.addAlbum`) | `GET /api/albums/:slug` |
| Category | `/?category=:slug` | Yes (`categoryController.addCategory`) | Filter query `?category=` |
| Campus | `/?campus=:slug` | Seeded (`ballica`, `canik`, `kavak`) | Filter query `?campus=` |

---

## 4. Files & Responsibilities
- `server/src/utils/slugify.js` — `slugify(text, fallback = 'post')` and `generateUniqueSlug(title, slugExists, { fallback })`
- `server/test/slugify.test.js` — 10 Node built-in unit tests (`node --test`) verifying Turkish letters, punctuation, empty inputs, 80-char truncation, custom fallbacks, `-2`/`-3` suffix deduplication and `cleanSlug`
- `server/src/services/{category,club,post,album}Service.js` — Provide `*SlugExists(slug)` checks to `generateUniqueSlug`
- `server/src/controllers/{category,club,post,album}Controller.js` — Call `generateUniqueSlug` on creation; public routes clean the slug from the URL with `cleanSlug()` (trim + lower-case, empty → `null`)

---

## 5. Edge Cases
- **Same title at the same moment:** if two reps saved the exact same title in the same millisecond, the database's `UNIQUE (slug)` rule would reject the second one and the rep gets an error to try again. Nothing breaks and no duplicate slug is ever saved.
- **Empty/emoji-only titles:** The fallback (`'post'` by default; `'club'`, `'category'`, `'album'` from their controllers) ensures `slug` never becomes empty and always satisfies the model regex `/^[a-z0-9-]+$/`.

---

## 6. 60-Second Oral-Exam Summary
- **`slugify()` maps Turkish characters (`İ`, `ı`, `ş`, `ğ`, `ü`, `ö`, `ç`) *before* `.toLowerCase()`** to avoid Unicode combining-dot bugs.
- **`generateUniqueSlug()` appends `-2`, `-3`, ...** by checking PostgreSQL; the `UNIQUE (slug)` rule is the final guarantee.
- **Categories, clubs, posts, and albums auto-generate slugs** on creation and never change them on edits, so existing links don't break.
