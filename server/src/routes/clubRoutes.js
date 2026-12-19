import { Router } from 'express';
import {
  listPublicClubs,
  getPublicClubBySlug,
} from '../controllers/clubController.js';

const router = Router();

// Mounted at /api/clubs in index.js
// Public: active clubs (?campus= filter)
router.get('/', listPublicClubs);
// Public: one club page with its events, announcements and albums
router.get('/:slug', getPublicClubBySlug);

export default router;
