import { getSitemapData } from '../services/sitemapService.js';

/**
 * Turn the database rows into named groups of { name, path, date } links.
 */
function buildSitemapGroups({ campuses, categories, clubs, posts, albums }) {
  return {
    campuses: campuses.map((c) => ({
      name: c.name,
      path: `/?campus=${encodeURIComponent(c.slug)}`,
    })),
    categories: categories.map((c) => ({
      name: c.name,
      path: `/?category=${encodeURIComponent(c.slug)}`,
    })),
    clubs: clubs.map((c) => ({
      name: c.name,
      path: `/clubs/${encodeURIComponent(c.slug)}`,
    })),
    events: posts
      .filter((p) => p.type === 'event')
      .map((p) => ({
        name: p.title,
        path: `/events/${encodeURIComponent(p.slug)}`,
        date: p.starts_at,
      })),
    announcements: posts
      .filter((p) => p.type === 'announcement')
      .map((p) => ({
        name: p.title,
        path: `/announcements/${encodeURIComponent(p.slug)}`,
        date: p.created_at,
      })),
    albums: albums.map((a) => ({
      name: a.title,
      path: `/albums/${encodeURIComponent(a.slug)}`,
      date: a.created_at,
    })),
  };
}

/** GET /api/sitemap — JSON for the visitor-facing HTML sitemap page (React /sitemap). */
export async function getSitemapJson(req, res) {
  try {
    const groups = buildSitemapGroups(await getSitemapData());
    // Always build from the database on each request, so new content shows up immediately
    res.set('Cache-Control', 'no-store');
    return res.json({ groups });
  } catch (err) {
    console.error('Load sitemap failed:', err.message);
    return res.status(500).json({ error: 'Failed to load sitemap' });
  }
}
