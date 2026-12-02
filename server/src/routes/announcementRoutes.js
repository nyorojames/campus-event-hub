import { Router } from 'express';
import {
  listPublicAnnouncements,
  getPublicAnnouncementBySlug,
} from '../controllers/postController.js';

const router = Router();

// Mounted at /api/announcements in index.js
router.get('/', listPublicAnnouncements);
router.get('/:slug', getPublicAnnouncementBySlug);

export default router;
