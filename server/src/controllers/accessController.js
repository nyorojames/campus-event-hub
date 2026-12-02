import { findAllClubs, findClubsByRep } from '../services/clubRepService.js';
import { getOverviewCounts } from '../services/adminService.js';

// GET /api/rep/clubs — admins see all clubs; club_reps see only their assigned clubs
export async function listManagedClubs(req, res) {
  try {
    const clubs =
      req.user.role === 'admin'
        ? await findAllClubs()
        : await findClubsByRep(req.user.id);

    return res.json({ role: req.user.role, clubs });
  } catch (err) {
    console.error('listManagedClubs failed:', err.message);
    return res.status(500).json({ error: 'Failed to load managed clubs' });
  }
}

// GET /api/rep/clubs/:clubId/verify — reached only after requireClubOwnership passes
export function confirmClubAccess(req, res) {
  return res.json({
    ok: true,
    clubId: req.clubId,
    user: req.user,
  });
}

// GET /api/rep/posts/:postId/verify — reached only after post-level ownership passes
export function confirmPostAccess(req, res) {
  return res.json({
    ok: true,
    postId: Number(req.params.postId),
    clubId: req.clubId,
    user: req.user,
  });
}

// GET /api/admin/overview — reached only after requireRole('admin') passes
export async function getAdminOverview(req, res) {
  try {
    const counts = await getOverviewCounts();
    return res.json({ ok: true, counts });
  } catch (err) {
    console.error('getAdminOverview failed:', err.message);
    return res.status(500).json({ error: 'Failed to load admin overview' });
  }
}
