import { Router } from 'express';
import { listCategories } from '../controllers/categoryController.js';

const router = Router();

// Mounted at /api/categories in index.js
// Public: all categories (for filters and forms)
router.get('/', listCategories);

export default router;
