import { Router } from 'express';
import {
  listPublicEvents,
  getPublicEventBySlug,
} from '../controllers/postController.js';

const router = Router();

// Mounted at /api/events in index.js
// Public: upcoming events (?campus= and ?category= filters)
router.get('/', listPublicEvents);
// Public: one event by its slug
router.get('/:slug', getPublicEventBySlug);

export default router;
