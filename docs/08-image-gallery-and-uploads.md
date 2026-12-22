# 08 — Image Gallery & File Uploads

## 1. Overview (What & Why)
Clubs document past events with **photo albums (`albums`)** containing uploaded photos (`photos`). Images are stored on disk in the server folder `server/uploads/gallery/` (git-ignored), while PostgreSQL stores only the path, like `/uploads/gallery/<uuid>.<ext>` (keeping DB backups small and fast). Reps (and admins) can add, **edit** (album title, photo captions) and delete from the Club Panel; visitors click a photo to open a full-size viewer and slide left/right.

Seed albums use real photos kept in `server/src/db/seed-images/`: free Wikimedia Commons images (CC BY-SA 4.0) and Samsun Üniversitesi news photos, each credited in its caption and in `CREDITS.md`. `npm run seed` copies them into `server/uploads/seed/`. One drawn SVG placeholder and three empty albums are left for reps to replace or fill through the normal upload.

---

## 2. Four-Layer Upload Security (`albumRoutes.js` + `uploadMiddleware.js` + `albumController.js`)
Never trust file extensions or `Content-Type` headers—an attacker can rename `exploit.php` or `script.js` to `photo.jpg`. We stop malicious uploads at four layers:

1. **Auth, CSRF & Ownership *before* buffering bytes:**
   - `doubleCsrfProtection`, `requireLogin`, `requireClubOwnership(getClubIdFromAlbumParam)`, and `albumIdParamRule` run **before** `uploadPhotosMiddleware`. A logged-out user or rep from another club cannot even make `multer` read their request stream into memory (`401`/`403`).
2. **MIME, extension & size caps in memory (`multer.memoryStorage()`):**
   - `MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024` (`5 MB` per image)
   - `MAX_PHOTOS_PER_UPLOAD = 10` files per batch (`upload.array('photos', 10)`)
   - `fileFilter` rejects any file whose MIME or extension is not JPEG (`.jpg`/`.jpeg`), PNG (`.png`), or WebP (`.webp`), returning clean JSON `400`.
3. **Magic-byte verification (`detectImageExtension(buffer)`):**
   - Before writing a single byte to disk, `albumController.uploadAlbumPhotos()` inspects raw binary headers on every uploaded file:
     - JPEG: `FF D8 FF`
     - PNG: `89 50 4E 47 0D 0A 1A 0A`
     - WebP: `"RIFF"` + 4 bytes + `"WEBP"`
   - If any file fails signature inspection, nothing is saved to disk (`400` JSON).
4. **UUID filenames & hardened static serving:**
   - `saveVerifiedImage()` ignores the user's `originalname` completely and writes `crypto.randomUUID() + '.' + ext` into `server/uploads/gallery/`.
   - `server/src/index.js` mounts `express.static(UPLOADS_DIR, { dotfiles: 'deny', index: false, maxAge: '30d', immutable: true })` under `helmet()` (`X-Content-Type-Options: nosniff`).

---

## 3. API Endpoints

| Endpoint | Method | Access | Purpose |
| --- | --- | --- | --- |
| `/api/albums/:slug` | `GET` | Public | Album details + ordered photos for active clubs |
| `/api/rep/albums` | `GET` | `club_rep` | Club Panel album list with photos |
| `/api/albums` | `POST` | `requireClubOwnership(getClubIdFromBody)` | Create album (optionally linked to club event) with auto-slug |
| `/api/albums/:albumId` | `PATCH` | `requireClubOwnership(getClubIdFromAlbumParam)` | Rename album `{ title }` (3–160 chars). The slug stays the same so links keep working |
| `/api/albums/:albumId` | `DELETE` | `requireClubOwnership(getClubIdFromAlbumParam)` | Delete album DB rows + unlink files from disk |
| `/api/albums/:albumId/photos` | `POST` | `requireClubOwnership(getClubIdFromAlbumParam)` | Upload 1–10 images (`multipart/form-data` field `photos`) |
| `/api/photos/:photoId` | `PATCH` | `requireClubOwnership(getClubIdFromPhotoParam)` | Change or clear a caption `{ caption }` (≤ 200 chars) |
| `/api/photos/:photoId` | `DELETE` | `requireClubOwnership(getClubIdFromPhotoParam)` | Delete single photo row + remove file from disk |

---

## 4. Files & Responsibilities
- `server/src/models/{Album,Photo}.js` — Schemas (`Album.post_id` nullable `SET NULL`, `Photo.album_id` `ON DELETE CASCADE`) and indexes
- `server/src/middleware/uploadMiddleware.js` — `uploadPhotosMiddleware`, `detectImageExtension`, `saveVerifiedImage`, `deleteUploadFile`
- `server/src/middleware/validators/albumValidator.js` — Album title & optional `postId` validation (`postId` verified to belong to same club), plus `updateAlbumRules` / `updatePhotoRules` for edits
- `server/src/services/albumService.js` — Sequelize album/photo queries, `updateAlbumTitle` / `updatePhotoCaption`, and deletion helpers returning disk paths to clean up
- `server/src/controllers/albumController.js` — Validates magic bytes, saves images, inserts `Photo` records, cleans up orphaned files on error or deletion
- `client/src/components/rep/AlbumManager.jsx` — **+ Yeni Albüm** opens the create form (title and linked event; the club only for reps of more than one club); each album row shows its title and photo count (plus the club name for reps of more than one club), an empty album says to use **Fotoğraf ekle**, and **Yayında gör** opens the public gallery; each album's **Fotoğraf ekle** opens its upload form (`AlbumUploadForm`); rename album, edit captions (**Açıklamayı düzenle**, `InlineEditForm`), delete album/photos (both ask with `window.confirm`)
- `client/src/components/rep/AlbumUploadForm.jsx` — The upload form: a drop box (a `<label>` for a hidden `<input type="file" multiple>`, so it can be clicked or have photos dragged onto it; `accept` makes the file picker show only JPEG/PNG/WebP); each chosen photo is shown as a preview with an **×** to remove it (`URL.createObjectURL` gives the local file a temporary address for `<img>`; the effect's cleanup frees it); one optional caption for all selected photos; **N fotoğrafı yükle** sends them as `FormData`. The form does not check type, size or count itself: the server does (section 2), and its error message is shown in red
- `client/src/views/AlbumDetailView.jsx` — Responsive public photo grid with `loading="lazy"` (`idx > 0`); clicking a photo opens `PhotoViewer` (Bootstrap `Modal` + `Carousel`) with prev/next buttons, arrow keys, swipe and the caption

---

## 5. Edge Cases & Cleanup
- **Orphaned disk file rollback:** If saving `Photo` rows fails in PostgreSQL after writing files to disk, `uploadAlbumPhotos` deletes the newly written files in `catch`. When deleting an album or photo, the controller calls `deleteUploadFile(photoPath)`, which resolves the path inside `server/uploads/` and refuses anything that escapes it (e.g. `/uploads/../index.js`).
- **UUID immutability & caching:** Because every upload gets a brand-new `randomUUID()` filename and never mutates, `maxAge: '30d'` + `immutable: true` safely caches gallery images in visitors' browsers.

---

## 6. 60-Second Oral-Exam Summary
- **Files live in `server/uploads/gallery/<uuid>.<ext>` while PostgreSQL stores only the `/uploads/gallery/...` path**, avoiding DB bloat and enabling long-term caching.
- **Spoofed extensions (e.g., a `.js` file renamed `.jpg`) are caught by `detectImageExtension()`** reading actual JPEG/PNG/WebP magic bytes before disk write.
- **Access checks (`CSRF` → `requireLogin` → `requireClubOwnership`) execute before `multer`** so unauthorized users cannot upload bytes or edit/delete another club's photos.
- **Full CRUD:** add (`POST`), edit (`PATCH` title/caption), delete (`DELETE`) in the Club Panel; the public album page opens photos in a sliding viewer.
- **Upload form:** drag or pick photos, see previews, remove a wrong one with **×**; all checks (type, size, count, magic bytes) happen on the server, because a request can skip the browser.
