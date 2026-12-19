import { Router } from 'express';
import { getCsrfToken } from '../controllers/csrfController.js';

const router = Router();

// Mounted at /api/csrf-token in index.js
// Gives the browser a CSRF token to send with POST/PUT/PATCH/DELETE
router.get('/', getCsrfToken);

export default router;
