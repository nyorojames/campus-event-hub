import { User, Club, ClubRep } from '../models/index.js';

// Always force role = 'student' on self-registration; never return password_hash
export async function createUser({ name, email, password }) {
  const created = await User.create({
    name,
    email,
    password, // hashed by the beforeValidate hook in models/User.js
    role: 'student',
  });
  return {
    id: created.id,
    name: created.name,
    email: created.email,
    role: created.role,
  };
}

// Used by login so the controller can compare bcrypt password_hash
export async function findUserByEmail(email) {
  const user = await User.findOne({
    where: { email },
    attributes: ['id', 'name', 'email', 'password_hash', 'role'],
    raw: true,
  });
  return user || null;
}

// Used by /api/me; selects only safe public fields (omits password_hash)
export async function findUserById(id) {
  const user = await User.findByPk(id, {
    attributes: ['id', 'name', 'email', 'role'],
    raw: true,
  });
  return user || null;
}

// List all users safely with their assigned clubs for admin user/rep management
export async function findAllUsers() {
  const users = await User.findAll({
    attributes: ['id', 'name', 'email', 'role', 'created_at'],
    include: [
      {
        model: Club,
        as: 'clubs',
        attributes: ['id', 'name', 'slug'],
        through: { attributes: [] },
      },
    ],
    order: [
      ['name', 'ASC'],
      ['email', 'ASC'],
      [{ model: Club, as: 'clubs' }, 'name', 'ASC'],
    ],
  });

  return users.map((user) => {
    const plain = user.get({ plain: true });
    return {
      id: plain.id,
      name: plain.name,
      email: plain.email,
      role: plain.role,
      created_at: plain.created_at,
      clubs: plain.clubs || [],
    };
  });
}

/**
 * Change a user's role from the admin panel. Two safety rules: an admin cannot
 * demote themself, and the last remaining admin cannot be demoted.
 */
export async function updateUserRoleByAdmin({
  targetUserId,
  nextRole,
  actorUserId,
}) {
  if (Number(targetUserId) === Number(actorUserId) && nextRole !== 'admin') {
    return { status: 400, error: 'You cannot remove your own admin role' };
  }

  const target = await User.findByPk(targetUserId);
  if (!target) {
    return { status: 404, error: 'User not found' };
  }

  if (target.role === 'admin' && nextRole !== 'admin') {
    const adminCount = await User.count({ where: { role: 'admin' } });
    if (adminCount <= 1) {
      return {
        status: 409,
        error: 'Cannot demote the last remaining administrator',
      };
    }
  }

  target.role = nextRole;
  await target.save();

  // A student manages no clubs, so remove their club_reps links
  if (nextRole === 'student') {
    await ClubRep.destroy({ where: { user_id: target.id } });
  }

  // Return the user in the same shape as the admin users list (with their clubs)
  const clubs = await target.getClubs({
    attributes: ['id', 'name', 'slug'],
    joinTableAttributes: [],
    order: [['name', 'ASC']],
  });
  return {
    user: {
      id: target.id,
      name: target.name,
      email: target.email,
      role: target.role,
      created_at: target.created_at,
      clubs: clubs.map((club) => ({ id: club.id, name: club.name, slug: club.slug })),
    },
  };
}
