import { Router } from 'express';
import {
  loginLimiter,
  registerLimiter,
} from '../middleware/rateLimitMiddleware.js';
import { handleValidationErrors } from '../middleware/validators/common.js';
import {
  registerRules,
  loginRules,
} from '../middleware/validators/authValidator.js';
import {
  register,
  login,
  logout,
} from '../controllers/authController.js';

const router = Router();

// Mounted at /api/auth in index.js so we do not repeat /auth on every route
// Create an account and log in
router.post(
  '/register',
  registerLimiter,
  registerRules,
  handleValidationErrors,
  register
);
// Log in (limited to a few tries per IP)
router.post(
  '/login',
  loginLimiter,
  loginRules,
  handleValidationErrors,
  login
);
// Log out: delete the session
router.post('/logout', logout);

export default router;
