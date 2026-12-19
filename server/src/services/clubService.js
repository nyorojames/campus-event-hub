import { Club, Campus, User, ClubRep } from '../models/index.js';

// Turn a Sequelize club into the plain object the client uses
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

// Active clubs for the Clubs page (optional campus filter)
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

// One active club by its slug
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

// One club with its reps (admin)
async function findClubByIdAdmin(id) {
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

// Every club, active or hidden, with its reps (admin)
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

// true if a club already uses this slug
export async function clubSlugExists(slug) {
  const row = await Club.findOne({
    where: { slug },
    attributes: ['id'],
    raw: true,
  });
  return Boolean(row);
}

// Add a club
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

// Edit a club (slug stays). null = not found
export async function updateClub(
  id,
  { name, description, campusId, instagramUrl, whatsappUrl, isActive }
) {
  const club = await Club.findByPk(id);
  if (!club) {
    return null;
  }

  club.name = name;
  club.description = description;
  club.campus_id = campusId;
  club.instagram_url = instagramUrl;
  club.whatsapp_url = whatsappUrl;
  club.is_active = isActive;
  await club.save();

  return findClubByIdAdmin(club.id);
}

// Hide or show a club. null = not found
export async function setClubActive(id, isActive) {
  const club = await Club.findByPk(id);
  if (!club) {
    return null;
  }

  club.is_active = isActive;
  await club.save();
  return findClubByIdAdmin(club.id);
}

// Delete a club. null = not found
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

// Make a user a rep of a club (a student becomes club_rep)
export async function assignRepToClub({ clubId, userId }) {
  const club = await Club.findByPk(clubId);
  if (!club) {
    return { status: 404, error: 'Club not found' };
  }

  const user = await User.findByPk(userId);
  if (!user) {
    return { status: 404, error: 'User not found' };
  }

  const existing = await ClubRep.findOne({
    where: { user_id: userId, club_id: clubId },
  });
  if (existing) {
    return { status: 409, error: 'User is already assigned to this club' };
  }

  await ClubRep.create({ user_id: userId, club_id: clubId });

  // A student becomes club_rep; an admin stays admin
  if (user.role === 'student') {
    user.role = 'club_rep';
    await user.save();
  }

  return {
    rep: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

// Remove a rep from a club (no clubs left → back to student)
export async function removeRepFromClub({ clubId, userId }) {
  const deletedCount = await ClubRep.destroy({
    where: { user_id: userId, club_id: clubId },
  });
  if (deletedCount === 0) {
    return { status: 404, error: 'Rep assignment not found' };
  }

  const remaining = await ClubRep.count({ where: { user_id: userId } });
  if (remaining === 0) {
    // An admin stays admin
    await User.update(
      { role: 'student' },
      { where: { id: userId, role: 'club_rep' } }
    );
  }

  return { ok: true };
}
