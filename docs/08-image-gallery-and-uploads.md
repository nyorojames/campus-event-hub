# 08 — Image Gallery & File Uploads

## 1. Overview (What & Why)
Clubs document past events with **photo albums (`albums`)** containing uploaded photos (`photos`). Images are stored on disk under `server/uploads/` (git-ignored), while PostgreSQL stores only relative paths like `/uploads/<uuid>.<ext>` (keeping DB backups small and fast).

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
   - `saveVerifiedImage()` ignores the user's `originalname` completely and writes `crypto.randomUUID() + '.' + ext` into `server/uploads/`.
   - `server/src/index.js` mounts `express.static(UPLOADS_DIR, { dotfiles: 'deny', index: false, maxAge: '30d', immutable: true })` under `helmet()` (`X-Content-Type-Options: nosniff`).

---

## 3. API Endpoints

| Endpoint | Method | Access | Purpose |
| --- | --- | --- | --- |
| `/api/albums/:slug` | `GET` | Public | Album details + ordered photos for active clubs |
| `/api/rep/albums` | `GET` | `club_rep` / `admin` | Club Panel album list with photos |
| `/api/albums` | `POST` | `requireClubOwnership(getClubIdFromBody)` | Create album (optionally linked to club event) with auto-slug |
| `/api/albums/:albumId` | `DELETE` | `requireClubOwnership(getClubIdFromAlbumParam)` | Delete album DB rows + unlink files from disk |
| `/api/albums/:albumId/photos` | `POST` | `requireClubOwnership(getClubIdFromAlbumParam)` | Upload 1–10 images (`multipart/form-data` field `photos`) |
| `/api/photos/:photoId` | `DELETE` | `requireClubOwnership(getClubIdFromPhotoParam)` | Delete single photo row + remove file from disk |

---

## 4. Files & Responsibilities
- `server/src/models/{Album,Photo}.js` — Schemas (`Album.post_id` nullable `SET NULL`, `Photo.album_id` `ON DELETE CASCADE`) and indexes
- `server/src/middleware/uploadMiddleware.js` — `uploadPhotosMiddleware`, `detectImageExtension`, `saveVerifiedImage`, `deleteUploadFile`
- `server/src/middleware/validators/albumValidator.js` — Album title & optional `postId` validation (`postId` verified to belong to same club)
- `server/src/services/albumService.js` — Sequelize album/photo queries and deletion helpers returning disk paths to clean up
- `server/src/controllers/albumController.js` — Validates magic bytes, saves images, inserts `Photo` records, cleans up orphaned files on error or deletion
- `client/src/components/rep/AlbumManager.jsx` — Create album, pick linked event, multi-file upload form, delete album/photos
- `client/src/views/AlbumDetailView.jsx` — Responsive public photo grid with `loading="lazy"` (`idx > 0`)

---

## 5. Edge Cases & Cleanup
- **Orphaned disk file rollback:** If saving `Photo` rows fails in PostgreSQL after writing files to disk, `uploadAlbumPhotos` deletes the newly written files in `catch`. When deleting an album or photo, the controller calls `deleteUploadFile(photoPath)` cleanly.
- **UUID immutability & caching:** Because every upload gets a brand-new `randomUUID()` filename and never mutates, `maxAge: '30d'` + `immutable: true` safely caches gallery images in visitors' browsers.

---

## 6. 60-Second Oral-Exam Summary
- **Files live in `server/uploads/<uuid>.<ext>` while PostgreSQL stores only `/uploads/...` paths**, avoiding DB bloat and enabling long-term caching.
- **Spoofed extensions (e.g., a `.js` file renamed `.jpg`) are caught by `detectImageExtension()`** reading actual JPEG/PNG/WebP magic bytes before disk write.
- **Access checks (`CSRF` → `requireLogin` → `requireClubOwnership`) execute before `multer`** so unauthorized users cannot upload bytes or delete another club's photos.
