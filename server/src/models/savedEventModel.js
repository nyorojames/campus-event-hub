import pool from '../db/pool.js';

/** Check whether postId refers to an active club's published event. */
export async function isPublishedActiveEvent(postId) {
  const result = await pool.query(
    `SELECT 1
     FROM posts p
     INNER JOIN clubs c ON c.id = p.club_id
     WHERE p.id = $1
       AND p.type = 'event'
       AND p.status = 'published'
       AND c.is_active = TRUE`,
    [postId]
  );
  return result.rows.length > 0;
}

/** Save an event bookmark for a user (composite PK prevents duplicates cleanly). */
export async function saveEventForUser(userId, postId) {
  await pool.query(
    `INSERT INTO saved_events (user_id, post_id)
     VALUES ($1, $2)
     ON CONFLICT (user_id, post_id) DO NOTHING`,
    [userId, postId]
  );
}

/** Remove a saved event bookmark for a user. */
export async function unsaveEventForUser(userId, postId) {
  await pool.query(
    'DELETE FROM saved_events WHERE user_id = $1 AND post_id = $2',
    [userId, postId]
  );
}

/** List all saved published events for a user, ordered soonest-first. */
export async function findSavedEventsByUser(userId) {
  const result = await pool.query(
    `SELECT p.id,
            p.type,
            p.title,
            p.slug,
            p.body,
            p.starts_at,
            p.venue,
            p.open_to_non_members,
            p.created_at,
            se.created_at AS saved_at,
            c.id AS club_id,
            c.name AS club_name,
            c.slug AS club_slug,
            ca.id AS campus_id,
            ca.name AS campus_name,
            ca.slug AS campus_slug,
            cat.id AS category_id,
            cat.name AS category_name,
            cat.slug AS category_slug
     FROM saved_events se
     INNER JOIN posts p ON p.id = se.post_id
     INNER JOIN clubs c ON c.id = p.club_id
     LEFT JOIN campuses ca ON ca.id = p.campus_id
     LEFT JOIN categories cat ON cat.id = p.category_id
     WHERE se.user_id = $1
       AND p.type = 'event'
       AND p.status = 'published'
       AND c.is_active = TRUE
     ORDER BY p.starts_at ASC, p.id ASC`,
    [userId]
  );
  return result.rows;
}
