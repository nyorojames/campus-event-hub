import { getSitemapData } from '../services/sitemapService.js';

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

/** Generate a dynamic XML sitemap built from PostgreSQL campuses, categories, clubs, posts, and albums. */
export async function getSitemapXml(req, res) {
  try {
    const baseUrl = (
      process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`
    ).replace(/\/+$/, '');

    const { campuses, categories, clubs, posts, albums } =
      await getSitemapData();

    const entries = [
      { loc: `${baseUrl}/` },
      { loc: `${baseUrl}/announcements` },
      { loc: `${baseUrl}/clubs` },
    ];

    for (const campus of campuses) {
      entries.push({
        loc: `${baseUrl}/?campus=${encodeURIComponent(campus.slug)}`,
      });
    }

    for (const category of categories) {
      entries.push({
        loc: `${baseUrl}/?category=${encodeURIComponent(category.slug)}`,
      });
    }

    for (const club of clubs) {
      entries.push({
        loc: `${baseUrl}/clubs/${encodeURIComponent(club.slug)}`,
      });
    }

    for (const post of posts) {
      const prefix = post.type === 'announcement' ? 'announcements' : 'events';
      entries.push({
        loc: `${baseUrl}/${prefix}/${encodeURIComponent(post.slug)}`,
        lastmod: formatIsoDate(post.created_at),
      });
    }

    for (const album of albums) {
      entries.push({
        loc: `${baseUrl}/albums/${encodeURIComponent(album.slug)}`,
        lastmod: formatIsoDate(album.created_at),
      });
    }

    const urlsXml = entries
      .map((entry) => {
        const lastmodTag = entry.lastmod
          ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>`
          : '';
        return `  <url><loc>${escapeXml(entry.loc)}</loc>${lastmodTag}</url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;

    return res.type('application/xml; charset=utf-8').send(xml);
  } catch (err) {
    console.error('Generate sitemap.xml failed:', err.message);
    return res.status(500).type('text/plain').send('Failed to generate sitemap');
  }
}
