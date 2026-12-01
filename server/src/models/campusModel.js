import pool from '../db/pool.js';

/** Return all campuses sorted alphabetically by name. */
export async function findAllCampuses() {
  const result = await pool.query(
    'SELECT id, name, slug FROM campuses ORDER BY name ASC'
  );
  return result.rows;
}

/** Look up a single campus by ID, or return null if not found. */
export async function findCampusById(id) {
  const result = await pool.query(
    'SELECT id, name, slug FROM campuses WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

/** Insert a new campus and return the created row. */
export async function createCampus({ name, slug }) {
  const result = await pool.query(
    'INSERT INTO campuses (name, slug) VALUES ($1, $2) RETURNING id, name, slug',
    [name, slug]
  );
  return result.rows[0];
}

/** Update an existing campus's name and slug, returning null if missing. */
export async function updateCampus(id, { name, slug }) {
  const result = await pool.query(
    'UPDATE campuses SET name = $1, slug = $2 WHERE id = $3 RETURNING id, name, slug',
    [name, slug, id]
  );
  return result.rows[0] || null;
}

/** Delete a campus by ID, returning the deleted row or null if missing. */
export async function deleteCampus(id) {
  const result = await pool.query(
    'DELETE FROM campuses WHERE id = $1 RETURNING id, name, slug',
    [id]
  );
  return result.rows[0] || null;
}
