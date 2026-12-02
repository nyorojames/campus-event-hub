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

router.get('/saved-events', requireLogin, listSavedEvents);
router.post(
  '/saved-events/:postId',
  requireLogin,
  postIdParamRule,
  handleValidationErrors,
  saveEventHandler
);
router.delete(
  '/saved-events/:postId',
  requireLogin,
  postIdParamRule,
  handleValidationErrors,
  unsaveEventHandler
);

export default router;
