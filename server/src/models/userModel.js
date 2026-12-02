import pool from '../db/pool.js';

// Always force role = 'student' on self-registration; never return password_hash
export async function createUser({ name, email, passwordHash }) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'student')
     RETURNING id, name, email, role`,
    [name, email, passwordHash]
  );
  return result.rows[0];
}

// Used by login so the controller can compare bcrypt password_hash
export async function findUserByEmail(email) {
  const result = await pool.query(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
}

// Used by /api/me; selects only safe public fields (omits password_hash)
export async function findUserById(id) {
  const result = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

// List all users safely with their assigned clubs for admin user/rep management
export async function findAllUsers() {
  const [usersResult, repsResult] = await Promise.all([
    pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY name ASC, email ASC'
    ),
    pool.query(
      `SELECT cr.user_id, c.id, c.name, c.slug
       FROM club_reps cr
       INNER JOIN clubs c ON c.id = cr.club_id
       ORDER BY c.name ASC`
    ),
  ]);

  const clubsByUser = new Map();
  for (const row of repsResult.rows) {
    const list = clubsByUser.get(row.user_id) || [];
    list.push({ id: row.id, name: row.name, slug: row.slug });
    clubsByUser.set(row.user_id, list);
  }

  return usersResult.rows.map((user) => ({
    ...user,
    clubs: clubsByUser.get(user.id) || [],
  }));
}

/**
 * Atomically update a user's role while blocking self-demotion and protecting
 * the last remaining administrator using row locks (SELECT ... FOR UPDATE).
 */
export async function updateUserRoleByAdmin({
  targetUserId,
  nextRole,
  actorUserId,
}) {
  if (targetUserId === actorUserId && nextRole !== 'admin') {
    return { status: 400, error: 'You cannot remove your own admin role' };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Serialize concurrent admin demotions and verify how many admins exist
    const adminsResult = await client.query(
      "SELECT id FROM users WHERE role = 'admin' FOR UPDATE"
    );

    const targetResult = await client.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1 FOR UPDATE',
      [targetUserId]
    );
    const target = targetResult.rows[0];
    if (!target) {
      await client.query('ROLLBACK');
      return { status: 404, error: 'User not found' };
    }

    if (
      target.role === 'admin' &&
      nextRole !== 'admin' &&
      adminsResult.rows.length <= 1
    ) {
      await client.query('ROLLBACK');
      return {
        status: 409,
        error: 'Cannot demote the last remaining administrator',
      };
    }

    const updatedResult = await client.query(
      `UPDATE users
       SET role = $1
       WHERE id = $2
       RETURNING id, name, email, role, created_at`,
      [nextRole, targetUserId]
    );

    if (nextRole === 'student') {
      await client.query('DELETE FROM club_reps WHERE user_id = $1', [
        targetUserId,
      ]);
    }

    await client.query('COMMIT');

    const clubsResult = await pool.query(
      `SELECT c.id, c.name, c.slug
       FROM club_reps cr
       INNER JOIN clubs c ON c.id = cr.club_id
       WHERE cr.user_id = $1
       ORDER BY c.name ASC`,
      [targetUserId]
    );

    return {
      user: {
        ...updatedResult.rows[0],
        clubs: clubsResult.rows,
      },
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
