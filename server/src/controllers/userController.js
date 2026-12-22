import { updateUserRoleByAdmin } from '../services/userService.js';

// PATCH /api/admin/users/:userId/role — change a user's role
// (an admin cannot demote themselves, and the last admin cannot be removed)
export async function changeUserRole(req, res) {
  const result = await updateUserRoleByAdmin({
    targetUserId: req.params.userId,
    nextRole: req.body.role,
    actorUserId: req.user.id,
  });

  // The service returns { status, error } when the change is not allowed
  if (result.error) {
    return res.status(result.status).json({ error: result.error });
  }

  return res.json({ user: result.user });
}
