import pool from '../db/pool.js';

// Model layer: runs plain SQL and returns data without knowing about HTTP req/res
export async function getDatabaseTime() {
  const result = await pool.query('SELECT NOW()');
  return result.rows[0].now;
}
