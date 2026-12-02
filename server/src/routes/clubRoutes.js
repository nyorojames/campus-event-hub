import { Router } from 'express';
import {
  listPublicClubs,
  getPublicClubBySlug,
} from '../controllers/clubController.js';

const router = Router();

// Mounted at /api/clubs in index.js
router.get('/', listPublicClubs);
router.get('/:slug', getPublicClubBySlug);

export default router;
