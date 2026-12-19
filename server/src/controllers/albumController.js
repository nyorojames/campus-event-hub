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
import { cleanSlug, generateUniqueSlug } from '../utils/slugify.js';
import {
  isForeignKeyViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

const MAX_CAPTION_LENGTH = 200;

// GET /api/rep/albums — albums the rep can manage, with their photos
export async function listRepAlbums(req, res) {
  try {
    const albums = await findAlbumsForRep(req.user.id);
    return res.json({ albums });
  } catch (err) {
    console.error('List rep albums failed:', err.message);
    return res.status(500).json({ error: 'Failed to load albums' });
  }
}

// POST /api/albums — create an album (optionally linked to one of the club's events)
export async function addAlbum(req, res) {
  const { title, postId = null } = req.body;
  const clubId = req.clubId;

  try {
    // The linked event must belong to the same club
    if (postId !== null) {
      const postClubId = await findPostClubId(postId);
      if (!postClubId || postClubId !== clubId) {
        return res
          .status(400)
          .json({ error: 'Selected event does not belong to this club' });
      }
    }

    // "Bahar Şenliği" → "bahar-senligi"
    const slug = await generateUniqueSlug(title, albumSlugExists, {
      fallback: 'album',
    });
    const album = await createAlbum({ clubId, postId, title, slug });
    return res.status(201).json({ album: { ...album, photos: [] } });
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

// PATCH /api/albums/:albumId — rename an album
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

// PATCH /api/photos/:photoId — change a photo's caption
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

// DELETE /api/albums/:albumId — delete the album and its photo files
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

// POST /api/albums/:albumId/photos — check each photo, save it to disk, then to the database
export async function uploadAlbumPhotos(req, res) {
  const files = req.files || [];
  if (files.length === 0) {
    return res
      .status(400)
      .json({ error: 'Please select at least one image to upload' });
  }

  // One caption for all photos in this upload (optional)
  const rawCaption =
    typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
  if (rawCaption.length > MAX_CAPTION_LENGTH) {
    return res.status(400).json({
      error: `Caption must be ${MAX_CAPTION_LENGTH} characters or fewer`,
    });
  }
  const caption = rawCaption || null;

  // Check every file first, so nothing is saved if one of them is not a real image
  for (const file of files) {
    if (!detectImageExtension(file.buffer)) {
      return res.status(400).json({
        error:
          'One or more files are not valid JPEG, PNG, or WebP images',
      });
    }
  }

  // Save the files, then add one database row per photo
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
    // Something failed: delete the files we already saved
    await Promise.all(savedPaths.map((publicPath) => deleteUploadFile(publicPath)));
    console.error('Upload album photos failed:', err.message);
    return res.status(500).json({ error: 'Failed to save uploaded photos' });
  }
}

// DELETE /api/photos/:photoId — delete the photo row and its file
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

// GET /api/albums/:slug — public album page
export async function getPublicAlbumBySlug(req, res) {
  const slug = cleanSlug(req.params.slug);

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
