import { Router } from 'express';
import { requireLogin, requireRole } from '../middleware/authMiddleware.js';
import { getAdminStats, recordVisit } from '../controllers/statsController.js';

const router = Router();

router.get('/visits/ping', recordVisit);
router.get('/admin/stats', requireLogin, requireRole('admin'), getAdminStats);

export default router;
