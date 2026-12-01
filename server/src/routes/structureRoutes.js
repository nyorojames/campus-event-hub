import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import {
  idParamRule,
  campusOrCategoryRules,
  handleValidationErrors,
} from '../middleware/validators/structureValidator.js';
import {
  listCampuses,
  addCampus,
  editCampus,
  removeCampus,
} from '../controllers/campusController.js';
import {
  listCategories,
  addCategory,
  editCategory,
  removeCategory,
} from '../controllers/categoryController.js';

const router = Router();

// Public structural lookups
router.get('/campuses', listCampuses);
router.get('/categories', listCategories);

// Admin-only campus management
router.post(
  '/admin/campuses',
  requireLogin,
  requireRole('admin'),
  campusOrCategoryRules,
  handleValidationErrors,
  addCampus
);
router.put(
  '/admin/campuses/:id',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  campusOrCategoryRules,
  handleValidationErrors,
  editCampus
);
router.delete(
  '/admin/campuses/:id',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  handleValidationErrors,
  removeCampus
);

// Admin-only category management
router.post(
  '/admin/categories',
  requireLogin,
  requireRole('admin'),
  campusOrCategoryRules,
  handleValidationErrors,
  addCategory
);
router.put(
  '/admin/categories/:id',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  campusOrCategoryRules,
  handleValidationErrors,
  editCategory
);
router.delete(
  '/admin/categories/:id',
  requireLogin,
  requireRole('admin'),
  idParamRule,
  handleValidationErrors,
  removeCategory
);

export default router;
