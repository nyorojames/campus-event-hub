import { Router } from 'express';
import { requireLogin } from '../middleware/authMiddleware.js';
import { handleValidationErrors } from '../middleware/validators/common.js';
import { postIdParamRule } from '../middleware/validators/postValidator.js';
import {
  listSavedEvents,
  saveEventHandler,
  unsaveEventHandler,
} from '../controllers/savedEventController.js';

const router = Router();

// Mounted at /api/saved-events in index.js
// Saving events needs a logged-in user
router.use(requireLogin);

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
