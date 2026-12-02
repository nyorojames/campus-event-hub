import { Router } from 'express';
import { listCampuses } from '../controllers/campusController.js';

const router = Router();

// Mounted at /api/campuses in index.js
router.get('/', listCampuses);

export default router;
