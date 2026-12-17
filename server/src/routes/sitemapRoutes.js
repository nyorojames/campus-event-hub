import { Router } from 'express';
import { getSitemapJson } from '../controllers/sitemapController.js';

const router = Router();

router.get('/', getSitemapJson); // GET /api/sitemap, for the HTML page at /sitemap

export default router;
