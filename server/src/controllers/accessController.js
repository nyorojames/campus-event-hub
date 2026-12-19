import { findAllClubs, findClubsByRep } from '../services/clubRepService.js';

// GET /api/rep/clubs — admins get every club, reps only their own
export async function listManagedClubs(req, res) {
  try {
    const clubs =
      req.user.role === 'admin'
        ? await findAllClubs()
        : await findClubsByRep(req.user.id);

    return res.json({ clubs });
  } catch (err) {
    console.error('listManagedClubs failed:', err.message);
    return res.status(500).json({ error: 'Failed to load managed clubs' });
  }
}
