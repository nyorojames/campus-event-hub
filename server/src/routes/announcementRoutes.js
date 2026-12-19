import { Router } from 'express';
import {
  listPublicAnnouncements,
  getPublicAnnouncementBySlug,
} from '../controllers/postController.js';

const router = Router();

// Mounted at /api/announcements in index.js
// Public: published announcements (?campus=, ?category=, ?limit=)
router.get('/', listPublicAnnouncements);
// Public: one announcement by its slug
router.get('/:slug', getPublicAnnouncementBySlug);

export default router;
