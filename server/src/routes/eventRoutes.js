import { Router } from 'express';
import {
  listPublicEvents,
  getPublicEventBySlug,
} from '../controllers/postController.js';

const router = Router();

// Mounted at /api/events in index.js
router.get('/', listPublicEvents);
router.get('/:slug', getPublicEventBySlug);

export default router;
