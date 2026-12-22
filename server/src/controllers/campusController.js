import { findAllCampuses } from '../services/campusService.js';

// GET /api/campuses — the 3 campuses, A to Z
export async function listCampuses(req, res) {
  const campuses = await findAllCampuses();
  return res.json({ campuses });
}
