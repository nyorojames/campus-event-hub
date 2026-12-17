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
router.get('/:slug', getPublicAlbumBySlug);

router.post(
  '/',
  requireLogin,
  requireClubOwnership(getClubIdFromBody),
  createAlbumRules,
  handleValidationErrors,
  addAlbum
);
router.patch(
  '/:albumId',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  updateAlbumRules,
  handleValidationErrors,
  editAlbum
);
router.delete(
  '/:albumId',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  handleValidationErrors,
  removeAlbum
);
router.post(
  '/:albumId/photos',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  handleValidationErrors,
  uploadPhotosMiddleware,
  uploadAlbumPhotos
);

export default router;
