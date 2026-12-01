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

// List all users safely for admin club-rep management (never select password_hash)
export async function findAllUsers() {
  const result = await pool.query(
    'SELECT id, name, email, role FROM users ORDER BY name ASC, email ASC'
  );
  return result.rows;
}
