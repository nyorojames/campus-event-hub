import { Router } from 'express';
import {
  requireLogin,
  requireRole,
  requireClubOwnership,
  getClubIdFromBody,
  getClubIdFromPostParam,
} from '../middleware/authMiddleware.js';
import {
  createPostRules,
  updatePostRules,
  postIdParamRule,
  rejectPostRules,
  adminPostListRules,
  handleValidationErrors,
} from '../middleware/validators/postValidator.js';
import {
  addPost,
  listRepPosts,
  editPost,
  submitPostForApproval,
  listAdminPosts,
  approvePostHandler,
  rejectPostHandler,
  listPublicEvents,
  getPublicEventBySlug,
  listPublicAnnouncements,
  getPublicAnnouncementBySlug,
} from '../controllers/postController.js';

const router = Router();

// Public event & announcement discovery
router.get('/events', listPublicEvents);
router.get('/events/:slug', getPublicEventBySlug);
router.get('/announcements', listPublicAnnouncements);
router.get('/announcements/:slug', getPublicAnnouncementBySlug);

// Club rep + admin post management
router.get(
  '/rep/posts',
  requireLogin,
  requireRole('club_rep', 'admin'),
  listRepPosts
);
router.post(
  '/posts',
  requireLogin,
  requireClubOwnership(getClubIdFromBody),
  createPostRules,
  handleValidationErrors,
  addPost
);
router.put(
  '/posts/:postId',
  requireLogin,
  requireClubOwnership(getClubIdFromPostParam),
  postIdParamRule,
  updatePostRules,
  handleValidationErrors,
  editPost
);
router.post(
  '/posts/:postId/submit',
  requireLogin,
  requireClubOwnership(getClubIdFromPostParam),
  postIdParamRule,
  handleValidationErrors,
  submitPostForApproval
);

// Admin-only approval queue
router.get(
  '/admin/posts',
  requireLogin,
  requireRole('admin'),
  adminPostListRules,
  handleValidationErrors,
  listAdminPosts
);
router.post(
  '/admin/posts/:postId/approve',
  requireLogin,
  requireRole('admin'),
  postIdParamRule,
  handleValidationErrors,
  approvePostHandler
);
router.post(
  '/admin/posts/:postId/reject',
  requireLogin,
  requireRole('admin'),
  postIdParamRule,
  rejectPostRules,
  handleValidationErrors,
  rejectPostHandler
);

export default router;
