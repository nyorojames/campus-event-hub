import { Router } from 'express';
import { getSitemapXml } from '../controllers/sitemapController.js';

const router = Router();

// Mounted at /sitemap.xml in index.js
router.get('/', getSitemapXml);

export default router;
