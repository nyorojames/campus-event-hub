import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import {
  updateUserRoleRules,
  handleValidationErrors,
} from '../middleware/validators/userValidator.js';
import { changeUserRole } from '../controllers/userController.js';

const router = Router();

router.patch(
  '/admin/users/:userId/role',
  requireLogin,
  requireRole('admin'),
  updateUserRoleRules,
  handleValidationErrors,
  changeUserRole
);

export default router;
