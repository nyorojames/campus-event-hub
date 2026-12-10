import { Router } from 'express';
import {
  getSitemapJson,
  getSitemapXml,
} from '../controllers/sitemapController.js';

const router = Router();

// Mounted at the root in index.js, because the two sitemap URLs have different prefixes
router.get('/sitemap.xml', getSitemapXml); // for search engines
router.get('/api/sitemap', getSitemapJson); // for the HTML page at /sitemap

export default router;
