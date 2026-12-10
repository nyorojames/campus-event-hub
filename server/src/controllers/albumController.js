import { findPostClubId } from '../services/clubRepService.js';
import {
  albumSlugExists,
  createAlbum,
  createPhotos,
  deleteAlbum,
  deletePhoto,
  findAlbumsForRep,
  findPublicAlbumBySlug,
  updateAlbumTitle,
  updatePhotoCaption,
} from '../services/albumService.js';
import {
  deleteUploadFile,
  detectImageExtension,
  saveVerifiedImage,
} from '../middleware/uploadMiddleware.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  isUniqueViolation,
  isForeignKeyViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

const MAX_SLUG_ATTEMPTS = 3;
const MAX_CAPTION_LENGTH = 200;

/** List albums managed by the authenticated club rep or admin (with embedded photos). */
export async function listRepAlbums(req, res) {
  try {
    const albums = await findAlbumsForRep(req.user);
    return res.json({ albums });
  } catch (err) {
    console.error('List rep albums failed:', err.message);
    return res.status(500).json({ error: 'Failed to load albums' });
  }
}

/** Create a club photo album with an optional linked post and unique Turkish-safe slug. */
export async function addAlbum(req, res) {
  const { title, postId = null } = req.body;
  const clubId = req.clubId;

  try {
    if (postId !== null) {
      const postClubId = await findPostClubId(postId);
      if (!postClubId || postClubId !== clubId) {
        return res
          .status(400)
          .json({ error: 'Selected event does not belong to this club' });
      }
    }

    for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
      const slug = await generateUniqueSlug(title, albumSlugExists, {
        fallback: 'album',
      });

      try {
        const album = await createAlbum({ clubId, postId, title, slug });
        return res.status(201).json({ album: { ...album, photos: [] } });
      } catch (err) {
        if (isUniqueViolation(err) && attempt < MAX_SLUG_ATTEMPTS - 1) {
          continue;
        }
        throw err;
      }
    }

    return res.status(409).json({ error: 'Could not reserve a unique slug' });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isForeignKeyViolation(err)) {
      return res
        .status(400)
        .json({ error: 'Selected club or event does not exist' });
    }
    console.error('Create album failed:', err.message);
    return res.status(500).json({ error: 'Failed to create album' });
  }
}

/** Rename an album (PATCH /api/albums/:albumId). */
export async function editAlbum(req, res) {
  try {
    const album = await updateAlbumTitle(req.params.albumId, req.body.title);
    if (!album) {
      return res.status(404).json({ error: 'Album not found' });
    }
    return res.json({ album });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    console.error('Update album failed:', err.message);
    return res.status(500).json({ error: 'Failed to update album' });
  }
}

/** Change a photo's caption (PATCH /api/photos/:photoId). */
export async function editPhoto(req, res) {
  try {
    const photo = await updatePhotoCaption(req.params.photoId, req.body.caption);
    if (!photo) {
      return res.status(404).json({ error: 'Photo not found' });
    }
    return res.json({ photo });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    console.error('Update photo failed:', err.message);
    return res.status(500).json({ error: 'Failed to update photo' });
  }
}

/** Delete an album and remove all of its uploaded image files from disk. */
export async function removeAlbum(req, res) {
  try {
    const result = await deleteAlbum(req.params.albumId);
    if (!result) {
      return res.status(404).json({ error: 'Album not found' });
    }

    await Promise.all(
      result.photoPaths.map((photoPath) => deleteUploadFile(photoPath))
    );
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete album failed:', err.message);
    return res.status(500).json({ error: 'Failed to delete album' });
  }
}

/** Verify uploaded image buffers via magic bytes, write safe UUID files, and save DB rows. */
export async function uploadAlbumPhotos(req, res) {
  const files = req.files || [];
  if (files.length === 0) {
    return res
      .status(400)
      .json({ error: 'Please select at least one image to upload' });
  }

  const rawCaption =
    typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
  if (rawCaption.length > MAX_CAPTION_LENGTH) {
    return res.status(400).json({
      error: `Caption must be ${MAX_CAPTION_LENGTH} characters or fewer`,
    });
  }
  const caption = rawCaption || null;

  // Validate magic bytes on every buffer before saving anything to disk
  for (const file of files) {
    if (!detectImageExtension(file.buffer)) {
      return res.status(400).json({
        error:
          'One or more files are not valid JPEG, PNG, or WebP images',
      });
    }
  }

  const savedPaths = [];
  try {
    for (const file of files) {
      const publicPath = await saveVerifiedImage(file.buffer);
      savedPaths.push(publicPath);
    }

    const photos = await createPhotos(
      req.params.albumId,
      savedPaths.map((publicPath) => ({ path: publicPath, caption }))
    );

    return res.status(201).json({ photos });
  } catch (err) {
    await Promise.all(savedPaths.map((publicPath) => deleteUploadFile(publicPath)));
    console.error('Upload album photos failed:', err.message);
    return res.status(500).json({ error: 'Failed to save uploaded photos' });
  }
}

/** Delete one photo record from PostgreSQL and unlink its image file from disk. */
export async function removePhoto(req, res) {
  try {
    const deleted = await deletePhoto(req.params.photoId);
    if (!deleted) {
      return res.status(404).json({ error: 'Photo not found' });
    }

    await deleteUploadFile(deleted.path);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete photo failed:', err.message);
    return res.status(500).json({ error: 'Failed to delete photo' });
  }
}

/** Public album detail endpoint returning an active club's album and ordered photos. */
export async function getPublicAlbumBySlug(req, res) {
  const slug =
    typeof req.params.slug === 'string'
      ? req.params.slug.trim().toLowerCase()
      : '';

  if (!slug) {
    return res.status(404).json({ error: 'Album not found' });
  }

  try {
    const data = await findPublicAlbumBySlug(slug);
    if (!data) {
      return res.status(404).json({ error: 'Album not found' });
    }
    return res.json(data);
  } catch (err) {
    console.error('Get public album failed:', err.message);
    return res.status(500).json({ error: 'Failed to load album' });
  }
}
