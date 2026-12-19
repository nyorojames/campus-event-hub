import { findAllCampuses } from '../services/campusService.js';

// GET /api/campuses — the 3 campuses, A to Z
export async function listCampuses(req, res) {
  try {
    const campuses = await findAllCampuses();
    return res.json({ campuses });
  } catch (err) {
    console.error('List campuses failed:', err.message);
    return res.status(500).json({ error: 'Failed to load campuses' });
  }
}
