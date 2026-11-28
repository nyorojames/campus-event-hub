import { Router } from 'express';
import {
  requireLogin,
  requireRole,
  requireClubOwnership,
  getClubIdFromParam,
  getClubIdFromPostParam,
} from '../middleware/authMiddleware.js';
import {
  listManagedClubs,
  confirmClubAccess,
  confirmPostAccess,
  getAdminOverview,
} from '../controllers/accessController.js';

const router = Router();

// Club rep + admin routes
router.get(
  '/rep/clubs',
  requireLogin,
  requireRole('club_rep', 'admin'),
  listManagedClubs
);
router.get(
  '/rep/clubs/:clubId/verify',
  requireLogin,
  requireClubOwnership(getClubIdFromParam),
  confirmClubAccess
);
router.get(
  '/rep/posts/:postId/verify',
  requireLogin,
  requireClubOwnership(getClubIdFromPostParam),
  confirmPostAccess
);

// Admin-only routes
router.get(
  '/admin/overview',
  requireLogin,
  requireRole('admin'),
  getAdminOverview
);

export default router;
