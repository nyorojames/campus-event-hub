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
} from '../controllers/accessController.js';
import { listRepPosts } from '../controllers/postController.js';
import { listRepAlbums } from '../controllers/albumController.js';

const router = Router();

// Mounted at /api/rep in index.js
router.use(requireLogin);

router.get('/clubs', requireRole('club_rep', 'admin'), listManagedClubs);
router.get(
  '/clubs/:clubId/verify',
  requireClubOwnership(getClubIdFromParam),
  confirmClubAccess
);
router.get('/posts', requireRole('club_rep', 'admin'), listRepPosts);
router.get(
  '/posts/:postId/verify',
  requireClubOwnership(getClubIdFromPostParam),
  confirmPostAccess
);
router.get('/albums', requireRole('club_rep', 'admin'), listRepAlbums);

export default router;
