import { Router } from 'express';
import { pingVisit } from '../controllers/statsController.js';

const router = Router();

// Mounted at /api/visits in index.js
router.get('/ping', pingVisit);

export default router;
