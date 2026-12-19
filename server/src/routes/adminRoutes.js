import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import {
  handleValidationErrors,
  idParamRule,
} from '../middleware/validators/common.js';
import { categoryRules } from '../middleware/validators/categoryValidator.js';
import {
  clubRules,
  clubStatusRules,
  clubIdParamRule,
  assignRepRules,
  removeRepParamRules,
} from '../middleware/validators/clubValidator.js';
import {
  postIdParamRule,
  rejectPostRules,
} from '../middleware/validators/postValidator.js';
import { updateUserRoleRules } from '../middleware/validators/userValidator.js';
import {
  addCategory,
  editCategory,
  removeCategory,
} from '../controllers/categoryController.js';
import {
  listAdminClubs,
  listAdminUsers,
  addClub,
  editClub,
  toggleClubStatus,
  removeClub,
  assignClubRep,
  removeClubRep,
} from '../controllers/clubController.js';
import {
  listPendingPosts,
  getPendingCount,
  approvePostHandler,
  rejectPostHandler,
} from '../controllers/postController.js';
import { changeUserRole } from '../controllers/userController.js';

const router = Router();

// Mounted at /api/admin in index.js. Every route here: logged in + admin.
router.use(requireLogin, requireRole('admin'));

// How many posts wait for approval (the number on the admin bar)
router.get('/pending-count', getPendingCount);

// Add, rename and delete categories
router.post(
  '/categories',
  categoryRules,
  handleValidationErrors,
  addCategory
);
router.put(
  '/categories/:id',
  idParamRule,
  categoryRules,
  handleValidationErrors,
  editCategory
);
router.delete(
  '/categories/:id',
  idParamRule,
  handleValidationErrors,
  removeCategory
);

// All clubs, including hidden ones, with their reps
router.get('/clubs', listAdminClubs);
// Add, edit, hide/show and delete clubs
router.post('/clubs', clubRules, handleValidationErrors, addClub);
router.put('/clubs/:id', idParamRule, clubRules, handleValidationErrors, editClub);
router.patch(
  '/clubs/:id/status',
  idParamRule,
  clubStatusRules,
  handleValidationErrors,
  toggleClubStatus
);
router.delete('/clubs/:id', idParamRule, handleValidationErrors, removeClub);
// Make a user a rep of a club, or remove them
router.post(
  '/clubs/:clubId/reps',
  clubIdParamRule,
  assignRepRules,
  handleValidationErrors,
  assignClubRep
);
router.delete(
  '/clubs/:clubId/reps/:userId',
  removeRepParamRules,
  handleValidationErrors,
  removeClubRep
);

// List users and change a user's role
router.get('/users', listAdminUsers);
router.patch(
  '/users/:userId/role',
  updateUserRoleRules,
  handleValidationErrors,
  changeUserRole
);

// The approval queue: list pending posts, approve, reject
router.get('/posts', listPendingPosts);
router.post(
  '/posts/:postId/approve',
  postIdParamRule,
  handleValidationErrors,
  approvePostHandler
);
router.post(
  '/posts/:postId/reject',
  postIdParamRule,
  rejectPostRules,
  handleValidationErrors,
  rejectPostHandler
);

export default router;
