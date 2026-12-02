import { updateUserRoleByAdmin } from '../models/userModel.js';

/** Admin-only role change handler protecting against self-demotion and last-admin removal. */
export async function changeUserRole(req, res) {
  try {
    const result = await updateUserRoleByAdmin({
      targetUserId: req.params.userId,
      nextRole: req.body.role,
      actorUserId: req.user.id,
    });

    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }

    return res.json({ user: result.user });
  } catch (err) {
    console.error('Update user role failed:', err.message);
    return res.status(500).json({ error: 'Failed to update user role' });
  }
}
