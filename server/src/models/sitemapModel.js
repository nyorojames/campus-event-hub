import pool from '../db/pool.js';

/** Query all public campuses, categories, active clubs, published posts, and active albums for sitemap.xml. */
export async function getSitemapData() {
  const [campusesRes, categoriesRes, clubsRes, postsRes, albumsRes] =
    await Promise.all([
      pool.query('SELECT slug FROM campuses ORDER BY slug ASC'),
      pool.query('SELECT slug FROM categories ORDER BY slug ASC'),
      pool.query(
        'SELECT slug FROM clubs WHERE is_active = TRUE ORDER BY slug ASC'
      ),
      pool.query(
        `SELECT p.type, p.slug, p.created_at
         FROM posts p
         INNER JOIN clubs c ON c.id = p.club_id
         WHERE p.status = 'published' AND c.is_active = TRUE
         ORDER BY p.created_at DESC`
      ),
      pool.query(
        `SELECT a.slug, a.created_at
         FROM albums a
         INNER JOIN clubs c ON c.id = a.club_id
         WHERE c.is_active = TRUE
         ORDER BY a.created_at DESC`
      ),
    ]);

  return {
    campuses: campusesRes.rows,
    categories: categoriesRes.rows,
    clubs: clubsRes.rows,
    posts: postsRes.rows,
    albums: albumsRes.rows,
  };
}
