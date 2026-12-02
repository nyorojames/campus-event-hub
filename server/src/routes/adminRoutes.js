import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import {
  idParamRule,
  campusOrCategoryRules,
  handleValidationErrors,
} from '../middleware/validators/structureValidator.js';
import {
  clubRules,
  clubStatusRules,
  clubIdParamRule,
  assignRepRules,
  removeRepParamRules,
} from '../middleware/validators/clubValidator.js';
import {
  adminPostListRules,
  postIdParamRule,
  rejectPostRules,
} from '../middleware/validators/postValidator.js';
import { updateUserRoleRules } from '../middleware/validators/userValidator.js';
import { getAdminOverview } from '../controllers/accessController.js';
import { getAdminStats } from '../controllers/statsController.js';
import {
  addCampus,
  editCampus,
  removeCampus,
} from '../controllers/campusController.js';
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
  listAdminPosts,
  approvePostHandler,
  rejectPostHandler,
} from '../controllers/postController.js';
import { changeUserRole } from '../controllers/userController.js';

const router = Router();

// Mounted at /api/admin in index.js — all routes require authenticated admin
router.use(requireLogin, requireRole('admin'));

// Overview & analytics
router.get('/overview', getAdminOverview);
router.get('/stats', getAdminStats);

// Campuses CRUD
router.post('/campuses', campusOrCategoryRules, handleValidationErrors, addCampus);
router.put(
  '/campuses/:id',
  idParamRule,
  campusOrCategoryRules,
  handleValidationErrors,
  editCampus
);
router.delete('/campuses/:id', idParamRule, handleValidationErrors, removeCampus);

// Categories CRUD
router.post(
  '/categories',
  campusOrCategoryRules,
  handleValidationErrors,
  addCategory
);
router.put(
  '/categories/:id',
  idParamRule,
  campusOrCategoryRules,
  handleValidationErrors,
  editCategory
);
router.delete(
  '/categories/:id',
  idParamRule,
  handleValidationErrors,
  removeCategory
);

// Clubs & Rep assignment
router.get('/clubs', listAdminClubs);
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

// Users & role management
router.get('/users', listAdminUsers);
router.patch(
  '/users/:userId/role',
  updateUserRoleRules,
  handleValidationErrors,
  changeUserRole
);

// Post moderation queue
router.get('/posts', adminPostListRules, handleValidationErrors, listAdminPosts);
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
