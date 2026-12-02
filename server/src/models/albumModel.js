import pool from '../db/pool.js';

const ALBUM_WITH_META_SELECT = `
  SELECT a.id,
         a.club_id,
         c.name AS club_name,
         c.slug AS club_slug,
         a.post_id,
         p.title AS post_title,
         p.slug AS post_slug,
         a.title,
         a.slug,
         a.created_at,
         COUNT(ph.id)::int AS photo_count,
         (
           SELECT ph2.path
           FROM photos ph2
           WHERE ph2.album_id = a.id
           ORDER BY ph2.created_at ASC, ph2.id ASC
           LIMIT 1
         ) AS cover_photo_path
  FROM albums a
  INNER JOIN clubs c ON c.id = a.club_id
  LEFT JOIN posts p ON p.id = a.post_id
  LEFT JOIN photos ph ON ph.album_id = a.id
`;

const ALBUM_GROUP_BY = 'GROUP BY a.id, c.id, p.id';

/** Return true if an album with this slug already exists in PostgreSQL. */
export async function albumSlugExists(slug) {
  const result = await pool.query('SELECT 1 FROM albums WHERE slug = $1', [
    slug,
  ]);
  return result.rows.length > 0;
}

/** Look up a single album with club, optional event, photo count, and cover photo. */
export async function findAlbumById(id) {
  const result = await pool.query(
    `${ALBUM_WITH_META_SELECT}
     WHERE a.id = $1
     ${ALBUM_GROUP_BY}`,
    [id]
  );
  return result.rows[0] || null;
}

/** List albums visible in Rep Panel (all for admin, assigned clubs only for club_rep) with photos. */
export async function findAlbumsForRep(user) {
  let albumsResult;
  let photosResult;

  if (user.role === 'admin') {
    [albumsResult, photosResult] = await Promise.all([
      pool.query(
        `${ALBUM_WITH_META_SELECT}
         ${ALBUM_GROUP_BY}
         ORDER BY a.created_at DESC, a.id DESC`
      ),
      pool.query(
        `SELECT id, album_id, path, caption, created_at
         FROM photos
         ORDER BY created_at ASC, id ASC`
      ),
    ]);
  } else {
    [albumsResult, photosResult] = await Promise.all([
      pool.query(
        `${ALBUM_WITH_META_SELECT}
         INNER JOIN club_reps cr ON cr.club_id = a.club_id
         WHERE cr.user_id = $1
         ${ALBUM_GROUP_BY}
         ORDER BY a.created_at DESC, a.id DESC`,
        [user.id]
      ),
      pool.query(
        `SELECT ph.id, ph.album_id, ph.path, ph.caption, ph.created_at
         FROM photos ph
         INNER JOIN albums a ON a.id = ph.album_id
         INNER JOIN club_reps cr ON cr.club_id = a.club_id
         WHERE cr.user_id = $1
         ORDER BY ph.created_at ASC, ph.id ASC`,
        [user.id]
      ),
    ]);
  }

  const photosByAlbum = new Map();
  for (const photo of photosResult.rows) {
    const list = photosByAlbum.get(photo.album_id) || [];
    list.push(photo);
    photosByAlbum.set(photo.album_id, list);
  }

  return albumsResult.rows.map((album) => ({
    ...album,
    photos: photosByAlbum.get(album.id) || [],
  }));
}

/** List public albums for a specific active club, newest-first. */
export async function findPublicAlbumsByClubId(clubId) {
  const result = await pool.query(
    `${ALBUM_WITH_META_SELECT}
     WHERE a.club_id = $1 AND c.is_active = TRUE
     ${ALBUM_GROUP_BY}
     ORDER BY a.created_at DESC, a.id DESC`,
    [clubId]
  );
  return result.rows;
}

/** Fetch a public album (for an active club) and all its ordered photos by slug. */
export async function findPublicAlbumBySlug(slug) {
  const albumResult = await pool.query(
    `${ALBUM_WITH_META_SELECT}
     WHERE c.is_active = TRUE AND a.slug = $1
     ${ALBUM_GROUP_BY}`,
    [slug]
  );
  const album = albumResult.rows[0];
  if (!album) {
    return null;
  }

  const photosResult = await pool.query(
    `SELECT id, album_id, path, caption, created_at
     FROM photos
     WHERE album_id = $1
     ORDER BY created_at ASC, id ASC`,
    [album.id]
  );

  return { album, photos: photosResult.rows };
}

/** Create a photo album for a club (optionally linked to one of its posts). */
export async function createAlbum({ clubId, postId = null, title, slug }) {
  const result = await pool.query(
    `INSERT INTO albums (club_id, post_id, title, slug)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [clubId, postId, title, slug]
  );
  return findAlbumById(result.rows[0].id);
}

/** Delete an album (CASCADE deletes photo rows) and return stored disk paths for cleanup. */
export async function deleteAlbum(albumId) {
  const photosResult = await pool.query(
    'SELECT path FROM photos WHERE album_id = $1',
    [albumId]
  );
  const albumResult = await pool.query(
    'DELETE FROM albums WHERE id = $1 RETURNING id',
    [albumId]
  );

  if (albumResult.rows.length === 0) {
    return null;
  }

  return {
    deleted: true,
    photoPaths: photosResult.rows.map((row) => row.path),
  };
}

/** Insert uploaded photo records in order into an album and return the created rows. */
export async function createPhotos(albumId, items) {
  const created = [];
  for (const item of items) {
    const result = await pool.query(
      `INSERT INTO photos (album_id, path, caption)
       VALUES ($1, $2, $3)
       RETURNING id, album_id, path, caption, created_at`,
      [albumId, item.path, item.caption]
    );
    created.push(result.rows[0]);
  }
  return created;
}

/** Delete a single photo row and return its stored path so the file can be removed from disk. */
export async function deletePhoto(photoId) {
  const result = await pool.query(
    'DELETE FROM photos WHERE id = $1 RETURNING id, album_id, path',
    [photoId]
  );
  return result.rows[0] || null;
}
