import { Router } from 'express';
import {
  requireLogin,
  requireRole,
  requireClubOwnership,
  getClubIdFromBody,
  getClubIdFromAlbumParam,
  getClubIdFromPhotoParam,
} from '../middleware/authMiddleware.js';
import {
  createAlbumRules,
  albumIdParamRule,
  photoIdParamRule,
  handleValidationErrors,
} from '../middleware/validators/albumValidator.js';
import { uploadPhotosMiddleware } from '../middleware/uploadMiddleware.js';
import {
  listRepAlbums,
  addAlbum,
  removeAlbum,
  uploadAlbumPhotos,
  removePhoto,
  getPublicAlbumBySlug,
} from '../controllers/albumController.js';

const router = Router();

// Public album gallery view
router.get('/albums/:slug', getPublicAlbumBySlug);

// Club rep + admin album & photo management (ownership verified BEFORE multer touches memory)
router.get(
  '/rep/albums',
  requireLogin,
  requireRole('club_rep', 'admin'),
  listRepAlbums
);
router.post(
  '/albums',
  requireLogin,
  requireClubOwnership(getClubIdFromBody),
  createAlbumRules,
  handleValidationErrors,
  addAlbum
);
router.delete(
  '/albums/:albumId',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  handleValidationErrors,
  removeAlbum
);
router.post(
  '/albums/:albumId/photos',
  requireLogin,
  requireClubOwnership(getClubIdFromAlbumParam),
  albumIdParamRule,
  handleValidationErrors,
  uploadPhotosMiddleware,
  uploadAlbumPhotos
);
router.delete(
  '/photos/:photoId',
  requireLogin,
  requireClubOwnership(getClubIdFromPhotoParam),
  photoIdParamRule,
  handleValidationErrors,
  removePhoto
);

export default router;
