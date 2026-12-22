import { findClubsByRep } from '../services/clubRepService.js';

// GET /api/rep/clubs — the clubs this rep manages
export async function listManagedClubs(req, res) {
  const clubs = await findClubsByRep(req.user.id);

  return res.json({ clubs });
}
