// Load environment variables from server/.env before reading process.env
import 'dotenv/config';
import express from 'express';
import pool from './db/pool.js';
import sessionMiddleware from './middleware/session.js';
import authRoutes from './routes/auth.js';

const app = express();
const port = process.env.PORT || 3000;

// Parse incoming JSON request bodies into req.body
app.use(express.json());

// Attach req.session backed by PostgreSQL (`session` table)
app.use(sessionMiddleware);

// Mount authentication routes (/api/auth/* and /api/me)
app.use('/api', authRoutes);

// Health check route: verifies Express is up and can query PostgreSQL
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ ok: true, time: result.rows[0].now });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(500).json({ ok: false, error: 'Database connection failed' });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
