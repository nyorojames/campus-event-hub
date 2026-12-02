import { Router } from 'express';
import { recordVisit } from '../controllers/statsController.js';

const router = Router();

// Mounted at /api/visits in index.js
router.get('/ping', recordVisit);

export default router;
