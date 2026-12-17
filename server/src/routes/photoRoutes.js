import { Router } from 'express';
import {
  requireLogin,
  requireClubOwnership,
  getClubIdFromPhotoParam,
} from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validators/common.js';
import {
  photoIdParamRule,
  updatePhotoRules,
} from '../middleware/validators/albumValidator.js';
import { editPhoto, removePhoto } from '../controllers/albumController.js';

const router = Router();

// Mounted at /api/photos in index.js
router.patch(
  '/:photoId',
  requireLogin,
  requireClubOwnership(getClubIdFromPhotoParam),
  photoIdParamRule,
  updatePhotoRules,
  handleValidationErrors,
  editPhoto
);
router.delete(
  '/:photoId',
  requireLogin,
  requireClubOwnership(getClubIdFromPhotoParam),
  photoIdParamRule,
  handleValidationErrors,
  removePhoto
);

export default router;
