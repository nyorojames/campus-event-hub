import { Router } from 'express';
import {
  requireLogin,
  requireClubOwnership,
  getClubIdFromPhotoParam,
} from '../middleware/authMiddleware.js';
import {
  photoIdParamRule,
  handleValidationErrors,
} from '../middleware/validators/albumValidator.js';
import { removePhoto } from '../controllers/albumController.js';

const router = Router();

// Mounted at /api/photos in index.js
router.delete(
  '/:photoId',
  requireLogin,
  requireClubOwnership(getClubIdFromPhotoParam),
  photoIdParamRule,
  handleValidationErrors,
  removePhoto
);

export default router;
