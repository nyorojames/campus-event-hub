import { getSitemapData } from '../services/sitemapService.js';

// Fixed pages that exist whether or not the database has content
const STATIC_PATHS = ['/', '/announcements', '/clubs', '/sitemap'];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatIsoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

/**
 * Turn the database rows into named groups of { name, path, date } links.
 * Both sitemaps use this, so the HTML page and sitemap.xml always list the same URLs.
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

/** GET /sitemap.xml — the same links in the XML format search engines read. */
export async function getSitemapXml(req, res) {
  try {
    const baseUrl = (
      process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`
    ).replace(/\/+$/, '');

    const groups = buildSitemapGroups(await getSitemapData());
    const entries = [
      ...STATIC_PATHS.map((path) => ({ path })),
      ...Object.values(groups).flat(),
    ];

    const urlsXml = entries
      .map((entry) => {
        const lastmod = formatIsoDate(entry.date);
        const lastmodTag = lastmod ? `<lastmod>${lastmod}</lastmod>` : '';
        return `  <url><loc>${escapeXml(baseUrl + entry.path)}</loc>${lastmodTag}</url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

    return res.type('application/xml; charset=utf-8').send(xml);
  } catch (err) {
    console.error('Generate sitemap.xml failed:', err.message);
    return res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
}
