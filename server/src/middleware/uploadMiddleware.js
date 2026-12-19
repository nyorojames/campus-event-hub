import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

// 5 MB per photo, 10 photos per upload
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_PHOTOS_PER_UPLOAD = 10;

// Only these image types are accepted
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

// server/uploads (folder where photos are saved)
export const UPLOADS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'uploads'
);

// multer reads multipart/form-data (forms with files)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_PHOTOS_PER_UPLOAD,
  },
  // First quick check: file type and extension
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

// The form field is called "photos"
const uploadHandler = upload.array('photos', MAX_PHOTOS_PER_UPLOAD);

// Reads the uploaded photos into memory (req.files). Any problem → 400 with a clear message.
export function uploadPhotosMiddleware(req, res, next) {
  uploadHandler(req, res, (err) => {
    if (!err) {
      return next();
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res
          .status(400)
          .json({ error: 'Each image must be 5 MB or smaller' });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
          error: `You can upload at most ${MAX_PHOTOS_PER_UPLOAD} photos at once`,
        });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res
          .status(400)
          .json({ error: 'Unexpected file field; please upload under photos' });
      }
      return res.status(400).json({ error: err.message });
    }

    return res.status(400).json({ error: err.message || 'Invalid upload' });
  });
}

// Looks at the first bytes of the file to see if it really is a JPEG, PNG or WebP.
// A renamed file (e.g. virus.exe → cat.jpg) fails here.
export function detectImageExtension(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return null;
  }

  // JPEG starts with FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'jpg';
  }

  // PNG starts with 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP container: "RIFF" <4 bytes size> "WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

// Saves a checked image to server/uploads/gallery/ under a random name.
// Returns the path we store in the database, e.g. /uploads/gallery/<random>.jpg
export async function saveVerifiedImage(buffer) {
  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw new Error('Invalid image content');
  }

  const galleryDir = path.join(UPLOADS_DIR, 'gallery');
  await fs.mkdir(galleryDir, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(galleryDir, filename), buffer);
  return `/uploads/gallery/${filename}`;
}

// Deletes an uploaded file, given its /uploads/... path
export async function deleteUploadFile(publicPath) {
  if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
    return;
  }

  // Refuse paths that leave the uploads folder, e.g. "/uploads/../index.js"
  const fullPath = path.resolve(UPLOADS_DIR, publicPath.slice('/uploads/'.length));
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) {
    return;
  }

  try {
    await fs.unlink(fullPath);
  // ENOENT = file already gone, which is fine
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}
