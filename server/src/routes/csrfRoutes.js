import { Router } from 'express';
import { getCsrfToken } from '../controllers/csrfController.js';

const router = Router();

// Mounted at /api/csrf-token in index.js
router.get('/', getCsrfToken);

export default router;
