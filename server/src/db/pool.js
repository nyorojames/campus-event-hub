// Load server/.env so DATABASE_URL is available whether imported by index.js or seed.js
import 'dotenv/config';
import pg from 'pg';

// Shared PostgreSQL connection pool reused across the backend and scripts
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

export default pool;
