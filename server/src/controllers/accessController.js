import { findAllClubs, findClubsByRep } from '../services/clubRepService.js';
import { getOverviewCounts } from '../services/adminService.js';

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

// GET /api/admin/overview — the counts on the Admin Console's first page
export async function getAdminOverview(req, res) {
  try {
    const counts = await getOverviewCounts();
    return res.json({ ok: true, counts });
  } catch (err) {
    console.error('getAdminOverview failed:', err.message);
    return res.status(500).json({ error: 'Failed to load admin overview' });
  }
}
