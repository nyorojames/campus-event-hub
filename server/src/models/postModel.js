import pool from '../db/pool.js';

const POST_WITH_META_SELECT = `
  SELECT p.id,
         p.type,
         p.club_id,
         c.name AS club_name,
         c.slug AS club_slug,
         p.author_id,
         u.name AS author_name,
         p.category_id,
         cat.name AS category_name,
         p.campus_id,
         ca.name AS campus_name,
         ca.slug AS campus_slug,
         p.title,
         p.slug,
         p.body,
         p.starts_at,
         p.venue,
         p.open_to_non_members,
         p.status,
         p.reviewed_by,
         rev.name AS reviewer_name,
         p.rejection_reason,
         p.created_at
  FROM posts p
  INNER JOIN clubs c ON c.id = p.club_id
  INNER JOIN users u ON u.id = p.author_id
  LEFT JOIN categories cat ON cat.id = p.category_id
  LEFT JOIN campuses ca ON ca.id = p.campus_id
  LEFT JOIN users rev ON rev.id = p.reviewed_by
`;

/** Return true if a post with this slug already exists in PostgreSQL. */
export async function postSlugExists(slug) {
  const result = await pool.query('SELECT 1 FROM posts WHERE slug = $1', [
    slug,
  ]);
  return result.rows.length > 0;
}

/** Look up a single post with joined club/author/category/campus/reviewer details. */
export async function findPostById(id) {
  const result = await pool.query(`${POST_WITH_META_SELECT} WHERE p.id = $1`, [
    id,
  ]);
  return result.rows[0] || null;
}

/** Insert a new event or announcement post and return the created record with metadata. */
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
     RETURNING id`,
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
  return findPostById(result.rows[0].id);
}

/** List posts owned by clubs the rep manages (or all posts for an admin). */
export async function findPostsForRep({ userId, isAdmin }) {
  if (isAdmin) {
    const result = await pool.query(
      `${POST_WITH_META_SELECT} ORDER BY p.created_at DESC, p.id DESC`
    );
    return result.rows;
  }

  const result = await pool.query(
    `${POST_WITH_META_SELECT}
     INNER JOIN club_reps cr ON cr.club_id = p.club_id
     WHERE cr.user_id = $1
     ORDER BY p.created_at DESC, p.id DESC`,
    [userId]
  );
  return result.rows;
}

/** List posts for the admin approval queue, ordered oldest-first when reviewing pending. */
export async function findAdminPosts({ status = 'pending' } = {}) {
  if (status === 'all') {
    const result = await pool.query(
      `${POST_WITH_META_SELECT} ORDER BY p.created_at DESC, p.id DESC`
    );
    return result.rows;
  }

  const orderClause =
    status === 'pending'
      ? 'ORDER BY p.created_at ASC, p.id ASC'
      : 'ORDER BY p.created_at DESC, p.id DESC';

  const result = await pool.query(
    `${POST_WITH_META_SELECT} WHERE p.status = $1 ${orderClause}`,
    [status]
  );
  return result.rows;
}

/** Update editable content fields (keeping club_id, author_id, and slug stable). */
export async function updatePost(
  id,
  {
    type,
    categoryId,
    campusId,
    title,
    body,
    startsAt,
    venue,
    openToNonMembers,
    status,
    clearReview,
  }
) {
  const result = await pool.query(
    `UPDATE posts
     SET type = $1,
         category_id = $2,
         campus_id = $3,
         title = $4,
         body = $5,
         starts_at = $6,
         venue = $7,
         open_to_non_members = $8,
         status = $9,
         reviewed_by = CASE WHEN $10 THEN NULL ELSE reviewed_by END,
         rejection_reason = CASE WHEN $10 THEN NULL ELSE rejection_reason END
     WHERE id = $11
     RETURNING id`,
    [
      type,
      categoryId,
      campusId,
      title,
      body,
      startsAt,
      venue,
      openToNonMembers,
      status,
      Boolean(clearReview),
      id,
    ]
  );
  if (result.rows.length === 0) {
    return null;
  }
  return findPostById(result.rows[0].id);
}

/** Submit a draft or rejected post into the pending review queue. */
export async function submitPost(id) {
  const result = await pool.query(
    `UPDATE posts
     SET status = 'pending',
         reviewed_by = NULL,
         rejection_reason = NULL
     WHERE id = $1 AND status IN ('draft', 'rejected')
     RETURNING id`,
    [id]
  );
  if (result.rows.length === 0) {
    return null;
  }
  return findPostById(result.rows[0].id);
}

/** Approve a pending post for public visibility. */
export async function approvePost({ postId, reviewerId }) {
  const result = await pool.query(
    `UPDATE posts
     SET status = 'published',
         reviewed_by = $2,
         rejection_reason = NULL
     WHERE id = $1 AND status = 'pending'
     RETURNING id`,
    [postId, reviewerId]
  );
  if (result.rows.length === 0) {
    return null;
  }
  return findPostById(result.rows[0].id);
}

/** Reject a pending post with an admin explanation. */
export async function rejectPost({ postId, reviewerId, reason }) {
  const result = await pool.query(
    `UPDATE posts
     SET status = 'rejected',
         reviewed_by = $2,
         rejection_reason = $3
     WHERE id = $1 AND status = 'pending'
     RETURNING id`,
    [postId, reviewerId, reason]
  );
  if (result.rows.length === 0) {
    return null;
  }
  return findPostById(result.rows[0].id);
}

const PUBLIC_POST_SELECT = `
  SELECT p.id,
         p.type,
         p.title,
         p.slug,
         p.body,
         p.starts_at,
         p.venue,
         p.open_to_non_members,
         p.created_at,
         c.id AS club_id,
         c.name AS club_name,
         c.slug AS club_slug,
         c.description AS club_description,
         c.instagram_url AS club_instagram_url,
         c.whatsapp_url AS club_whatsapp_url,
         ca.id AS campus_id,
         ca.name AS campus_name,
         ca.slug AS campus_slug,
         cat.id AS category_id,
         cat.name AS category_name,
         cat.slug AS category_slug
  FROM posts p
  INNER JOIN clubs c ON c.id = p.club_id
  LEFT JOIN campuses ca ON ca.id = p.campus_id
  LEFT JOIN categories cat ON cat.id = p.category_id
`;

/** List upcoming published events for active clubs, sorted soonest-first. */
export async function findUpcomingPublishedEvents({
  campusSlug = null,
  categorySlug = null,
} = {}) {
  const conditions = [
    "p.type = 'event'",
    "p.status = 'published'",
    'c.is_active = TRUE',
    'p.starts_at >= NOW()',
  ];
  const params = [];

  if (campusSlug) {
    params.push(campusSlug);
    conditions.push(`ca.slug = $${params.length}`);
  }

  if (categorySlug) {
    params.push(categorySlug);
    conditions.push(`cat.slug = $${params.length}`);
  }

  const result = await pool.query(
    `${PUBLIC_POST_SELECT}
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.starts_at ASC, p.id ASC`,
    params
  );
  return result.rows;
}

/** Look up a single published event (including past published events) by its URL slug. */
export async function findPublishedEventBySlug(slug) {
  const result = await pool.query(
    `${PUBLIC_POST_SELECT}
     WHERE p.type = 'event'
       AND p.status = 'published'
       AND c.is_active = TRUE
       AND p.slug = $1`,
    [slug]
  );
  return result.rows[0] || null;
}

/** List published announcements for active clubs, sorted newest-first. */
export async function findPublishedAnnouncements({
  campusSlug = null,
  categorySlug = null,
  limit = null,
} = {}) {
  const conditions = [
    "p.type = 'announcement'",
    "p.status = 'published'",
    'c.is_active = TRUE',
  ];
  const params = [];

  if (campusSlug) {
    params.push(campusSlug);
    conditions.push(`ca.slug = $${params.length}`);
  }

  if (categorySlug) {
    params.push(categorySlug);
    conditions.push(`cat.slug = $${params.length}`);
  }

  let limitClause = '';
  if (Number.isInteger(limit) && limit > 0) {
    params.push(limit);
    limitClause = `LIMIT $${params.length}`;
  }

  const result = await pool.query(
    `${PUBLIC_POST_SELECT}
     WHERE ${conditions.join(' AND ')}
     ORDER BY p.created_at DESC, p.id DESC
     ${limitClause}`,
    params
  );
  return result.rows;
}

/** Look up a single published announcement by its URL slug. */
export async function findPublishedAnnouncementBySlug(slug) {
  const result = await pool.query(
    `${PUBLIC_POST_SELECT}
     WHERE p.type = 'announcement'
       AND p.status = 'published'
       AND c.is_active = TRUE
       AND p.slug = $1`,
    [slug]
  );
  return result.rows[0] || null;
}

/** List upcoming published events belonging to a specific active club. */
export async function findUpcomingPublishedEventsByClubId(clubId) {
  const result = await pool.query(
    `${PUBLIC_POST_SELECT}
     WHERE p.club_id = $1
       AND p.type = 'event'
       AND p.status = 'published'
       AND c.is_active = TRUE
       AND p.starts_at >= NOW()
     ORDER BY p.starts_at ASC, p.id ASC`,
    [clubId]
  );
  return result.rows;
}

/** List published announcements belonging to a specific active club, newest-first. */
export async function findPublishedAnnouncementsByClubId(clubId) {
  const result = await pool.query(
    `${PUBLIC_POST_SELECT}
     WHERE p.club_id = $1
       AND p.type = 'announcement'
       AND p.status = 'published'
       AND c.is_active = TRUE
     ORDER BY p.created_at DESC, p.id DESC`,
    [clubId]
  );
  return result.rows;
}
