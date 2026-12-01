import pool from '../db/pool.js';

/** Return all categories sorted alphabetically by name. */
export async function findAllCategories() {
  const result = await pool.query(
    'SELECT id, name, slug FROM categories ORDER BY name ASC'
  );
  return result.rows;
}

/** Look up a single category by ID, or return null if not found. */
export async function findCategoryById(id) {
  const result = await pool.query(
    'SELECT id, name, slug FROM categories WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
}

/** Insert a new category and return the created row. */
export async function createCategory({ name, slug }) {
  const result = await pool.query(
    'INSERT INTO categories (name, slug) VALUES ($1, $2) RETURNING id, name, slug',
    [name, slug]
  );
  return result.rows[0];
}

/** Update an existing category's name and slug, returning null if missing. */
export async function updateCategory(id, { name, slug }) {
  const result = await pool.query(
    'UPDATE categories SET name = $1, slug = $2 WHERE id = $3 RETURNING id, name, slug',
    [name, slug, id]
  );
  return result.rows[0] || null;
}

/** Delete a category by ID, returning the deleted row or null if missing. */
export async function deleteCategory(id) {
  const result = await pool.query(
    'DELETE FROM categories WHERE id = $1 RETURNING id, name, slug',
    [id]
  );
  return result.rows[0] || null;
}
