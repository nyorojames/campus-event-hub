import { findClubsByRep } from '../services/clubRepService.js';

// GET /api/rep/clubs — the clubs this rep manages
export async function listManagedClubs(req, res) {
  try {
    const clubs = await findClubsByRep(req.user.id);

    return res.json({ clubs });
  } catch (err) {
    console.error('listManagedClubs failed:', err.message);
    return res.status(500).json({ error: 'Failed to load managed clubs' });
  }
}
