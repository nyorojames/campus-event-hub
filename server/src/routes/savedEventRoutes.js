import { Router } from 'express';
import { requireLogin } from '../middleware/authMiddleware.js';
import {
  postIdParamRule,
  handleValidationErrors,
} from '../middleware/validators/postValidator.js';
import {
  listSavedEvents,
  saveEventHandler,
  unsaveEventHandler,
} from '../controllers/savedEventController.js';

const router = Router();

// Mounted at /api/saved-events in index.js
router.use(requireLogin);

router.get('/', listSavedEvents);
router.post('/:postId', postIdParamRule, handleValidationErrors, saveEventHandler);
router.delete(
  '/:postId',
  postIdParamRule,
  handleValidationErrors,
  unsaveEventHandler
);

export default router;
