import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_PHOTOS_PER_UPLOAD = 10;

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export const UPLOADS_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'uploads'
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_PHOTOS_PER_UPLOAD,
  },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

const uploadHandler = upload.array('photos', MAX_PHOTOS_PER_UPLOAD);

/** Parse multipart photos into memory and return clean JSON 400 on Multer errors. */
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

/** Verify actual image magic bytes so renamed scripts cannot masquerade as images. */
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

/**
 * Write a magic-byte-verified image buffer to server/uploads/<folder>/ with a random UUID
 * filename, and return the public path that is saved in the database.
 */
export async function saveVerifiedImage(buffer, folder = 'gallery') {
  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw new Error('Invalid image content');
  }

  await fs.mkdir(path.join(UPLOADS_DIR, folder), { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(UPLOADS_DIR, folder, filename), buffer);
  return `/uploads/${folder}/${filename}`;
}

/** Safely remove an uploaded file by its public /uploads/... path. */
export async function deleteUploadFile(publicPath) {
  if (typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) {
    return;
  }

  // Resolve inside UPLOADS_DIR and refuse anything that escapes it (e.g. "/uploads/../index.js")
  const fullPath = path.resolve(UPLOADS_DIR, publicPath.slice('/uploads/'.length));
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) {
    return;
  }

  try {
    await fs.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}
