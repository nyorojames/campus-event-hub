import { Router } from 'express';
import {
  requireLogin,
  requireClubOwnership,
  getClubIdFromBody,
} from '../middleware/authMiddleware.js';
import {
  createPostRules,
  handleValidationErrors,
} from '../middleware/validators/postValidator.js';
import { addPost } from '../controllers/postController.js';

const router = Router();

router.post(
  '/posts',
  requireLogin,
  requireClubOwnership(getClubIdFromBody),
  createPostRules,
  handleValidationErrors,
  addPost
);

export default router;
