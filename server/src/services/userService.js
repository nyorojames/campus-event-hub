import { sequelize, User, Club, ClubRep } from '../models/index.js';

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
 * Atomically update a user's role while blocking self-demotion and protecting
 * the last remaining administrator using row locks (SELECT ... FOR UPDATE).
 */
export async function updateUserRoleByAdmin({
  targetUserId,
  nextRole,
  actorUserId,
}) {
  if (Number(targetUserId) === Number(actorUserId) && nextRole !== 'admin') {
    return { status: 400, error: 'You cannot remove your own admin role' };
  }

  const outcome = await sequelize.transaction(async (transaction) => {
    // Serialize concurrent admin demotions and verify how many admins exist
    const admins = await User.findAll({
      where: { role: 'admin' },
      attributes: ['id'],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    const target = await User.findByPk(targetUserId, {
      attributes: ['id', 'name', 'email', 'role', 'created_at'],
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    if (!target) {
      return { status: 404, error: 'User not found' };
    }

    if (
      target.role === 'admin' &&
      nextRole !== 'admin' &&
      admins.length <= 1
    ) {
      return {
        status: 409,
        error: 'Cannot demote the last remaining administrator',
      };
    }

    target.role = nextRole;
    await target.save({ transaction });

    if (nextRole === 'student') {
      await ClubRep.destroy({
        where: { user_id: targetUserId },
        transaction,
      });
    }

    return {
      user: {
        id: target.id,
        name: target.name,
        email: target.email,
        role: target.role,
        created_at: target.created_at,
      },
    };
  });

  if (outcome.error) {
    return outcome;
  }

  const userWithClubs = await User.findByPk(targetUserId, {
    attributes: ['id'],
    include: [
      {
        model: Club,
        as: 'clubs',
        attributes: ['id', 'name', 'slug'],
        through: { attributes: [] },
      },
    ],
    order: [[{ model: Club, as: 'clubs' }, 'name', 'ASC']],
  });

  const clubs = userWithClubs
    ? userWithClubs.get({ plain: true }).clubs || []
    : [];

  return {
    user: {
      ...outcome.user,
      clubs,
    },
  };
}
