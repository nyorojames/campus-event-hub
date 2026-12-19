import { Router } from 'express';
import { listCampuses } from '../controllers/campusController.js';

const router = Router();

// Mounted at /api/campuses in index.js
// Public: the 3 campuses (for filters and forms)
router.get('/', listCampuses);

export default router;
