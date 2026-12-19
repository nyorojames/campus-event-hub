import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validators/common.js';
import { postIdParamRule } from '../middleware/validators/postValidator.js';
import {
  listSavedEvents,
  saveEventHandler,
  unsaveEventHandler,
} from '../controllers/savedEventController.js';

const router = Router();

// Mounted at /api/saved-events in index.js
// Only students can save events
router.use(requireLogin, requireRole('student'));

// The user's saved events (and their IDs, for the "Kaydedildi" buttons)
router.get('/', listSavedEvents);
// Save an event
router.post('/:postId', postIdParamRule, handleValidationErrors, saveEventHandler);
// Unsave an event
router.delete(
  '/:postId',
  postIdParamRule,
  handleValidationErrors,
  unsaveEventHandler
);

export default router;
