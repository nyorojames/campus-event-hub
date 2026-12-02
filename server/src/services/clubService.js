import { sequelize, Club, Campus, User, ClubRep } from '../models/index.js';
import { isUniqueViolation } from '../utils/dbErrors.js';

function formatClub(clubInstance, { includeReps = false } = {}) {
  const plain = clubInstance.get({ plain: true });
  const formatted = {
    id: plain.id,
    name: plain.name,
    slug: plain.slug,
    description: plain.description,
    campus_id: plain.campus_id,
    campus_name: plain.campus?.name ?? null,
    campus_slug: plain.campus?.slug ?? null,
    instagram_url: plain.instagram_url,
    whatsapp_url: plain.whatsapp_url,
    logo_path: plain.logo_path,
    is_active: plain.is_active,
  };

  if (includeReps) {
    formatted.reps = (plain.reps || []).map((rep) => ({
      id: rep.id,
      name: rep.name,
      email: rep.email,
      role: rep.role,
    }));
  }

  return formatted;
}

/** List active clubs for public directory, optionally filtered by campus slug. */
export async function findPublicClubs({ campusSlug = null } = {}) {
  const clubs = await Club.findAll({
    where: { is_active: true },
    include: [
      {
        model: Campus,
        as: 'campus',
        attributes: ['name', 'slug'],
        required: true,
        ...(campusSlug ? { where: { slug: campusSlug } } : {}),
      },
    ],
    order: [['name', 'ASC']],
  });

  return clubs.map((club) => formatClub(club));
}

/** Look up a single active club for public club detail pages by its URL slug. */
export async function findPublicClubBySlug(slug) {
  const club = await Club.findOne({
    where: { is_active: true, slug },
    include: [
      {
        model: Campus,
        as: 'campus',
        attributes: ['name', 'slug'],
        required: true,
      },
    ],
  });

  return club ? formatClub(club) : null;
}

/** Look up a single club with its assigned representatives for admin views. */
export async function findClubByIdAdmin(id) {
  const club = await Club.findByPk(id, {
    include: [
      {
        model: Campus,
        as: 'campus',
        attributes: ['name', 'slug'],
        required: true,
      },
      {
        model: User,
        as: 'reps',
        attributes: ['id', 'name', 'email', 'role'],
        through: { attributes: [] },
      },
    ],
    order: [[{ model: User, as: 'reps' }, 'name', 'ASC']],
  });

  return club ? formatClub(club, { includeReps: true }) : null;
}

/** List all clubs (active and inactive) together with their assigned representatives. */
export async function findAllClubsAdmin() {
  const clubs = await Club.findAll({
    include: [
      {
        model: Campus,
        as: 'campus',
        attributes: ['name', 'slug'],
        required: true,
      },
      {
        model: User,
        as: 'reps',
        attributes: ['id', 'name', 'email', 'role'],
        through: { attributes: [] },
      },
    ],
    order: [
      ['name', 'ASC'],
      [{ model: User, as: 'reps' }, 'name', 'ASC'],
    ],
  });

  return clubs.map((club) => formatClub(club, { includeReps: true }));
}

/** Check whether a club slug already exists in PostgreSQL. */
export async function clubSlugExists(slug) {
  const row = await Club.findOne({
    where: { slug },
    attributes: ['id'],
    raw: true,
  });
  return Boolean(row);
}

/** Insert a new club and return the full admin record (including empty reps list). */
export async function createClub({
  name,
  slug,
  description,
  campusId,
  instagramUrl,
  whatsappUrl,
}) {
  const created = await Club.create({
    name,
    slug,
    description,
    campus_id: campusId,
    instagram_url: instagramUrl,
    whatsapp_url: whatsappUrl,
  });
  return findClubByIdAdmin(created.id);
}

/** Update an existing club's details (keeping slug stable unless provided), returning null if not found. */
export async function updateClub(
  id,
  { name, slug, description, campusId, instagramUrl, whatsappUrl, isActive }
) {
  const club = await Club.findByPk(id);
  if (!club) {
    return null;
  }

  club.name = name;
  if (slug) {
    club.slug = slug;
  }
  club.description = description;
  club.campus_id = campusId;
  club.instagram_url = instagramUrl;
  club.whatsapp_url = whatsappUrl;
  club.is_active = isActive;
  await club.save();

  return findClubByIdAdmin(club.id);
}

/** Toggle whether a club is active (visible to the public), returning null if missing. */
export async function setClubActive(id, isActive) {
  const club = await Club.findByPk(id);
  if (!club) {
    return null;
  }

  club.is_active = isActive;
  await club.save();
  return findClubByIdAdmin(club.id);
}

/** Delete a club by ID, returning the deleted summary or null if missing. */
export async function deleteClub(id) {
  const club = await Club.findByPk(id, {
    attributes: ['id', 'name', 'slug'],
  });
  if (!club) {
    return null;
  }

  const summary = { id: club.id, name: club.name, slug: club.slug };
  await club.destroy();
  return summary;
}

/** Assign a user as a club rep and promote student -> club_rep atomically. */
export async function assignRepToClub({ clubId, userId }) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const club = await Club.findByPk(clubId, {
        attributes: ['id'],
        transaction,
      });
      if (!club) {
        return { status: 404, error: 'Club not found' };
      }

      const user = await User.findByPk(userId, {
        attributes: ['id', 'name', 'email', 'role'],
        transaction,
      });
      if (!user) {
        return { status: 404, error: 'User not found' };
      }

      const existing = await ClubRep.findOne({
        where: { user_id: userId, club_id: clubId },
        transaction,
      });
      if (existing) {
        return { status: 409, error: 'User is already assigned to this club' };
      }

      await ClubRep.create({ user_id: userId, club_id: clubId }, { transaction });

      // Never downgrade an admin; promote students so /rep becomes accessible immediately
      if (user.role === 'student') {
        user.role = 'club_rep';
        await user.save({ transaction });
      }

      return {
        rep: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      return { status: 409, error: 'User is already assigned to this club' };
    }
    throw err;
  }
}

/** Remove a user from a club and demote club_rep -> student if they have no clubs left. */
export async function removeRepFromClub({ clubId, userId }) {
  return sequelize.transaction(async (transaction) => {
    const deletedCount = await ClubRep.destroy({
      where: { user_id: userId, club_id: clubId },
      transaction,
    });
    if (deletedCount === 0) {
      return { status: 404, error: 'Rep assignment not found' };
    }

    const remaining = await ClubRep.count({
      where: { user_id: userId },
      transaction,
    });
    if (remaining === 0) {
      // Only demote club_rep back to student; never change admin roles
      await User.update(
        { role: 'student' },
        { where: { id: userId, role: 'club_rep' }, transaction }
      );
    }

    return { ok: true };
  });
}
