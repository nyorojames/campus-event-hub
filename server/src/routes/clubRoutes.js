import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import {
  idParamRule,
  clubRules,
  clubStatusRules,
  clubIdParamRule,
  assignRepRules,
  removeRepParamRules,
  handleValidationErrors,
} from '../middleware/validators/clubValidator.js';
import {
  listPublicClubs,
  getPublicClubBySlug,
  listAdminClubs,
  listAdminUsers,
  addClub,
  editClub,
  toggleClubStatus,
  removeClub,
  assignClubRep,
  removeClubRep,
} from '../controllers/clubController.js';

const router = Router();

// Public clubs directory & detail pages
router.get('/clubs', listPublicClubs);
router.get('/clubs/:slug', getPublicClubBySlug);

// Admin club and rep management
router.get('/admin/clubs', requireLogin, requireRole('admin'), listAdminClubs);
router.get('/admin/users', requireLogin, requireRole('admin'), listAdminUsers);
router.post(
  '/admin/clubs',
  requireLogin,
  requireRole('admin'),
  clubRules,
  handleValidationErrors,
  addClub
);
router.put(
  '/admin/clubs/:id',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  clubRules,
  handleValidationErrors,
  editClub
);
router.patch(
  '/admin/clubs/:id/status',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  clubStatusRules,
  handleValidationErrors,
  toggleClubStatus
);
router.delete(
  '/admin/clubs/:id',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  handleValidationErrors,
  removeClub
);
router.post(
  '/admin/clubs/:clubId/reps',
  requireLogin,
  requireRole('admin'),
  clubIdParamRule,
  assignRepRules,
  handleValidationErrors,
  assignClubRep
);
router.delete(
  '/admin/clubs/:clubId/reps/:userId',
  requireLogin,
  requireRole('admin'),
  removeRepParamRules,
  handleValidationErrors,
  removeClubRep
);

export default router;
