import pool from '../db/pool.js';

const CLUB_SELECT = `
  SELECT c.id,
         c.name,
         c.slug,
         c.description,
         c.campus_id,
         ca.name AS campus_name,
         ca.slug AS campus_slug,
         c.instagram_url,
         c.whatsapp_url,
         c.logo_path,
         c.is_active
  FROM clubs c
  INNER JOIN campuses ca ON ca.id = c.campus_id
`;

/** List active clubs for public directory, optionally filtered by campus slug. */
export async function findPublicClubs({ campusSlug = null } = {}) {
  if (campusSlug) {
    const result = await pool.query(
      `${CLUB_SELECT}
       WHERE c.is_active = TRUE AND ca.slug = $1
       ORDER BY c.name ASC`,
      [campusSlug]
    );
    return result.rows;
  }

  const result = await pool.query(
    `${CLUB_SELECT}
     WHERE c.is_active = TRUE
     ORDER BY c.name ASC`
  );
  return result.rows;
}

/** Look up a single active club for public club detail pages by its URL slug. */
export async function findPublicClubBySlug(slug) {
  const result = await pool.query(
    `${CLUB_SELECT}
     WHERE c.is_active = TRUE AND c.slug = $1`,
    [slug]
  );
  return result.rows[0] || null;
}

/** Look up a single club with its assigned representatives for admin views. */
export async function findClubByIdAdmin(id) {
  const clubResult = await pool.query(`${CLUB_SELECT} WHERE c.id = $1`, [id]);
  const club = clubResult.rows[0];
  if (!club) {
    return null;
  }

  const repsResult = await pool.query(
    `SELECT u.id, u.name, u.email, u.role
     FROM club_reps cr
     INNER JOIN users u ON u.id = cr.user_id
     WHERE cr.club_id = $1
     ORDER BY u.name ASC`,
    [id]
  );

  return { ...club, reps: repsResult.rows };
}

/** List all clubs (active and inactive) together with their assigned representatives. */
export async function findAllClubsAdmin() {
  const [clubsResult, repsResult] = await Promise.all([
    pool.query(`${CLUB_SELECT} ORDER BY c.name ASC`),
    pool.query(
      `SELECT cr.club_id, u.id, u.name, u.email, u.role
       FROM club_reps cr
       INNER JOIN users u ON u.id = cr.user_id
       ORDER BY u.name ASC`
    ),
  ]);

  const repsByClub = new Map();
  for (const row of repsResult.rows) {
    const list = repsByClub.get(row.club_id) || [];
    list.push({
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    });
    repsByClub.set(row.club_id, list);
  }

  return clubsResult.rows.map((club) => ({
    ...club,
    reps: repsByClub.get(club.id) || [],
  }));
}

/** Insert a new club and return the full admin record (including empty reps list). */
export async function createClub({
  name,
  slug,
  description,
  campusId,
  instagramUrl,
  whatsappUrl,
}) {
  const result = await pool.query(
    `INSERT INTO clubs (name, slug, description, campus_id, instagram_url, whatsapp_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [name, slug, description, campusId, instagramUrl, whatsappUrl]
  );
  return findClubByIdAdmin(result.rows[0].id);
}

/** Update an existing club's details, returning null if not found. */
export async function updateClub(
  id,
  { name, slug, description, campusId, instagramUrl, whatsappUrl, isActive }
) {
  const result = await pool.query(
    `UPDATE clubs
     SET name = $1,
         slug = $2,
         description = $3,
         campus_id = $4,
         instagram_url = $5,
         whatsapp_url = $6,
         is_active = $7
     WHERE id = $8
     RETURNING id`,
    [name, slug, description, campusId, instagramUrl, whatsappUrl, isActive, id]
  );
  if (result.rows.length === 0) {
    return null;
  }
  return findClubByIdAdmin(result.rows[0].id);
}

/** Toggle whether a club is active (visible to the public), returning null if missing. */
export async function setClubActive(id, isActive) {
  const result = await pool.query(
    'UPDATE clubs SET is_active = $1 WHERE id = $2 RETURNING id',
    [isActive, id]
  );
  if (result.rows.length === 0) {
    return null;
  }
  return findClubByIdAdmin(result.rows[0].id);
}

/** Delete a club by ID, returning the deleted summary or null if missing. */
export async function deleteClub(id) {
  const result = await pool.query(
    'DELETE FROM clubs WHERE id = $1 RETURNING id, name, slug',
    [id]
  );
  return result.rows[0] || null;
}

/** Assign a user as a club rep and promote student -> club_rep atomically. */
export async function assignRepToClub({ clubId, userId }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const clubRes = await client.query('SELECT id FROM clubs WHERE id = $1', [
      clubId,
    ]);
    if (clubRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { status: 404, error: 'Club not found' };
    }

    const userRes = await client.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return { status: 404, error: 'User not found' };
    }

    let rep = userRes.rows[0];
    try {
      await client.query(
        'INSERT INTO club_reps (user_id, club_id) VALUES ($1, $2)',
        [userId, clubId]
      );
    } catch (err) {
      if (err.code === '23505') {
        await client.query('ROLLBACK');
        return { status: 409, error: 'User is already assigned to this club' };
      }
      throw err;
    }

    // Never downgrade an admin; promote students so /rep becomes accessible immediately
    if (rep.role === 'student') {
      const updated = await client.query(
        `UPDATE users
         SET role = 'club_rep'
         WHERE id = $1
         RETURNING id, name, email, role`,
        [userId]
      );
      rep = updated.rows[0];
    }

    await client.query('COMMIT');
    return { rep };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Remove a user from a club and demote club_rep -> student if they have no clubs left. */
export async function removeRepFromClub({ clubId, userId }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const deleted = await client.query(
      'DELETE FROM club_reps WHERE user_id = $1 AND club_id = $2 RETURNING user_id',
      [userId, clubId]
    );
    if (deleted.rows.length === 0) {
      await client.query('ROLLBACK');
      return { status: 404, error: 'Rep assignment not found' };
    }

    const remaining = await client.query(
      'SELECT COUNT(*)::int AS count FROM club_reps WHERE user_id = $1',
      [userId]
    );
    if (remaining.rows[0].count === 0) {
      // Only demote club_rep back to student; never change admin roles
      await client.query(
        `UPDATE users
         SET role = 'student'
         WHERE id = $1 AND role = 'club_rep'`,
        [userId]
      );
    }

    await client.query('COMMIT');
    return { ok: true };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
