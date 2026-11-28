import { Router } from 'express';
import { checkHealth } from '../controllers/healthController.js';

const router = Router();

// Routes only map URL + HTTP method + middleware to a controller function
router.get('/health', checkHealth);

export default router;
