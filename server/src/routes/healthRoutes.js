import { Router } from 'express';
import { checkHealth } from '../controllers/healthController.js';

const router = Router();

// Mounted at /api/health in index.js
router.get('/', checkHealth);

export default router;
