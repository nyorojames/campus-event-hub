import { getDatabaseTime } from '../services/healthService.js';

export async function checkHealth(req, res) {
  try {
    const time = await getDatabaseTime();
    return res.json({ ok: true, time });
  } catch (err) {
    console.error('Health check failed:', err.message);
    return res.status(500).json({ ok: false, error: 'Database connection failed' });
  }
}
