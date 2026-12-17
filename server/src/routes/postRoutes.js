import { Router } from 'express';
import {
  requireLogin,
  requireClubOwnership,
  getClubIdFromBody,
  getClubIdFromPostParam,
} from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validators/common.js';
import {
  createPostRules,
  updatePostRules,
  postIdParamRule,
} from '../middleware/validators/postValidator.js';
import {
  addPost,
  editPost,
  submitPostForApproval,
} from '../controllers/postController.js';

const router = Router();

// Mounted at /api/posts in index.js
router.use(requireLogin);

router.post(
  '/',
  requireClubOwnership(getClubIdFromBody),
  createPostRules,
  handleValidationErrors,
  addPost
);
router.put(
  '/:postId',
  requireClubOwnership(getClubIdFromPostParam),
  postIdParamRule,
  updatePostRules,
  handleValidationErrors,
  editPost
);
router.post(
  '/:postId/submit',
  requireClubOwnership(getClubIdFromPostParam),
  postIdParamRule,
  handleValidationErrors,
  submitPostForApproval
);

export default router;
