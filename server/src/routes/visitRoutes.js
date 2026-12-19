import { Router } from 'express';
import { pingVisit } from '../controllers/statsController.js';

const router = Router();

// Mounted at /api/visits in index.js
// Called every 30 seconds by useSiteStats: counts the visit, returns the numbers
router.get('/ping', pingVisit);

export default router;
