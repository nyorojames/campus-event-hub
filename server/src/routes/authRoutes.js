import { Router } from 'express';
import {
  registerRules,
  loginRules,
  handleValidationErrors,
} from '../middleware/validators/authValidator.js';
import {
  register,
  login,
  logout,
  me,
} from '../controllers/authController.js';

const router = Router();

// Routes only wire URL paths + validation middleware -> controller handlers
router.post('/auth/register', registerRules, handleValidationErrors, register);
router.post('/auth/login', loginRules, handleValidationErrors, login);
router.post('/auth/logout', logout);
router.get('/me', me);

export default router;
