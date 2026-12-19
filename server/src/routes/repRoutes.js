import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import { listManagedClubs } from '../controllers/accessController.js';
import { listRepPosts } from '../controllers/postController.js';
import { listRepAlbums } from '../controllers/albumController.js';

const router = Router();

// Mounted at /api/rep in index.js
router.use(requireLogin);

// Rep panel data: my clubs, my posts, my albums (reps only)
router.get('/clubs', requireRole('club_rep'), listManagedClubs);
router.get('/posts', requireRole('club_rep'), listRepPosts);
router.get('/albums', requireRole('club_rep'), listRepAlbums);

export default router;
