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
// Every route below needs a logged-in user
router.use(requireLogin);

// logged in? → belongs to this club? → valid input? → controller.
// Rep creates an event or announcement (saved as draft or pending)
router.post(
  '/',
  requireClubOwnership(getClubIdFromBody),
  createPostRules,
  handleValidationErrors,
  addPost
);
// Rep edits a post
router.put(
  '/:postId',
  requireClubOwnership(getClubIdFromPostParam),
  postIdParamRule,
  updatePostRules,
  handleValidationErrors,
  editPost
);
// Rep sends a draft to the admin for approval
router.post(
  '/:postId/submit',
  requireClubOwnership(getClubIdFromPostParam),
  postIdParamRule,
  handleValidationErrors,
  submitPostForApproval
);

export default router;
