import pool from '../db/pool.js';

// Summary counts for the admin dashboard (reused on Day 13)
export async function getOverviewCounts() {
  const result = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM campuses) AS campuses,
      (SELECT COUNT(*)::int FROM categories) AS categories,
      (SELECT COUNT(*)::int FROM clubs) AS clubs,
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM posts WHERE status = 'pending') AS pending_posts
  `);
  return result.rows[0];
}
