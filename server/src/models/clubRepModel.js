import pool from '../db/pool.js';

// Check whether a user is assigned as a representative of a specific club
export async function isClubRep(userId, clubId) {
  const result = await pool.query(
    'SELECT 1 FROM club_reps WHERE user_id = $1 AND club_id = $2',
    [userId, clubId]
  );
  return result.rows.length > 0;
}

// List clubs assigned to a specific club representative
export async function findClubsByRep(userId) {
  const result = await pool.query(
    `SELECT c.id, c.name, c.slug, c.campus_id, c.is_active
     FROM clubs c
     INNER JOIN club_reps cr ON cr.club_id = c.id
     WHERE cr.user_id = $1
     ORDER BY c.name ASC`,
    [userId]
  );
  return result.rows;
}

// List all clubs (used when an admin accesses club management routes)
export async function findAllClubs() {
  const result = await pool.query(
    `SELECT id, name, slug, campus_id, is_active
     FROM clubs
     ORDER BY name ASC`
  );
  return result.rows;
}

// Look up which club a post belongs to directly in PostgreSQL
export async function findPostClubId(postId) {
  const result = await pool.query(
    'SELECT club_id FROM posts WHERE id = $1',
    [postId]
  );
  return result.rows[0] ? result.rows[0].club_id : null;
}

// Look up which club a photo album belongs to directly in PostgreSQL
export async function findAlbumClubId(albumId) {
  const result = await pool.query(
    'SELECT club_id FROM albums WHERE id = $1',
    [albumId]
  );
  return result.rows[0] ? result.rows[0].club_id : null;
}

// Look up which club a photo belongs to via its parent album in PostgreSQL
export async function findPhotoClubId(photoId) {
  const result = await pool.query(
    `SELECT a.club_id
     FROM photos p
     INNER JOIN albums a ON a.id = p.album_id
     WHERE p.id = $1`,
    [photoId]
  );
  return result.rows[0] ? result.rows[0].club_id : null;
}
