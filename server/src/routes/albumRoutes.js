import { Router } from 'express';
import {
  requireLogin,
  requireClubOwnership,
  getClubIdFromBody,
  getClubIdFromAlbumParam,
} from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validators/common.js';
import {
  createAlbumRules,
  updateAlbumRules,
  albumIdParamRule,
} from '../middleware/validators/albumValidator.js';
import { uploadPhotosMiddleware } from '../middleware/uploadMiddleware.js';
import {
  addAlbum,
  editAlbum,
  removeAlbum,
  uploadAlbumPhotos,
  getPublicAlbumBySlug,
} from '../controllers/albumController.js';

const router = Router();

// Mounted at /api/albums in index.js
// Public: one album with its photos
router.get('/:slug', getPublicAlbumBySlug);

// Rep creates an album for one of their clubs
// Order: logged in? → owns this club? → valid input? → controller
router.post(
  '/',
  requireLogin,
  requireClubOwnership(getClubIdFromBody),
  createAlbumRules,
  handleValidationErrors,
  addAlbum
);
// Rep renames an album
router.patch(
  '/:albumId',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  updateAlbumRules,
  handleValidationErrors,
  editAlbum
);
// Rep deletes an album (and its photo files)
router.delete(
  '/:albumId',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  handleValidationErrors,
  removeAlbum
);
// Rep uploads up to 10 photos into an album
router.post('/:albumId/photos',
  requireLogin,                                    // 1. logged in?
  requireClubOwnership(getClubIdFromAlbumParam),   // 2. rep of THIS album's club?
  albumIdParamRule, handleValidationErrors,        // 3. valid album ID?
  uploadPhotosMiddleware,                          // 4. only now read the file bytes
  uploadAlbumPhotos);                              // 5. verify and save

export default router;
