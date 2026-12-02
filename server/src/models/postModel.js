import pool from '../db/pool.js';

/** Return true if a post with this slug already exists in PostgreSQL. */
export async function postSlugExists(slug) {
  const result = await pool.query('SELECT 1 FROM posts WHERE slug = $1', [
    slug,
  ]);
  return result.rows.length > 0;
}

/** Insert a new event or announcement post and return the created row. */
export async function createPost({
  type,
  clubId,
  authorId,
  categoryId,
  campusId,
  title,
  slug,
  body,
  startsAt,
  venue,
  openToNonMembers,
  status,
}) {
  const result = await pool.query(
    `INSERT INTO posts (
       type, club_id, author_id, category_id, campus_id,
       title, slug, body, starts_at, venue, open_to_non_members, status
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id, type, club_id, author_id, category_id, campus_id,
               title, slug, body, starts_at, venue, open_to_non_members,
               status, created_at`,
    [
      type,
      clubId,
      authorId,
      categoryId,
      campusId,
      title,
      slug,
      body,
      startsAt,
      venue,
      openToNonMembers,
      status,
    ]
  );
  return result.rows[0];
}
