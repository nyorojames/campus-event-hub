import { findAllUsers } from '../services/userService.js';
import {
  findPublicClubs,
  findPublicClubBySlug,
  findAllClubsAdmin,
  clubSlugExists,
  createClub,
  updateClub,
  setClubActive,
  deleteClub,
  assignRepToClub,
  removeRepFromClub,
} from '../services/clubService.js';
import {
  findPublishedAnnouncementsByClubId,
  findUpcomingPublishedEventsByClubId,
  findPastPublishedEventsByClubId,
} from '../services/postService.js';
import { findPublicAlbumsByClubId } from '../services/albumService.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  isUniqueViolation,
  isForeignKeyViolation,
  isRestrictViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

export async function listPublicClubs(req, res) {
  const campusSlug =
    typeof req.query.campus === 'string' && req.query.campus.trim()
      ? req.query.campus.trim().toLowerCase()
      : null;

  try {
    const clubs = await findPublicClubs({ campusSlug });
    return res.json({ clubs });
  } catch (err) {
    console.error('List public clubs failed:', err.message);
    return res.status(500).json({ error: 'Failed to load clubs' });
  }
}

/** Public detail endpoint returning an active club with its upcoming and past events, announcements and albums. */
export async function getPublicClubBySlug(req, res) {
  const slug =
    typeof req.params.slug === 'string'
      ? req.params.slug.trim().toLowerCase()
      : '';

  if (!slug) {
    return res.status(404).json({ error: 'Club not found' });
  }

  try {
    const club = await findPublicClubBySlug(slug);
    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }

    const [upcomingEvents, pastEvents, announcements, albums] =
      await Promise.all([
        findUpcomingPublishedEventsByClubId(club.id),
        findPastPublishedEventsByClubId(club.id),
        findPublishedAnnouncementsByClubId(club.id),
        findPublicAlbumsByClubId(club.id),
      ]);

    return res.json({ club, upcomingEvents, pastEvents, announcements, albums });
  } catch (err) {
    console.error('Get public club failed:', err.message);
    return res.status(500).json({ error: 'Failed to load club details' });
  }
}

export async function listAdminClubs(req, res) {
  try {
    const clubs = await findAllClubsAdmin();
    return res.json({ clubs });
  } catch (err) {
    console.error('List admin clubs failed:', err.message);
    return res.status(500).json({ error: 'Failed to load clubs' });
  }
}

export async function listAdminUsers(req, res) {
  try {
    const users = await findAllUsers();
    return res.json({ users });
  } catch (err) {
    console.error('List admin users failed:', err.message);
    return res.status(500).json({ error: 'Failed to load users' });
  }
}

export async function addClub(req, res) {
  const { name, description, campusId, instagramUrl, whatsappUrl } = req.body;

  try {
    const slug =
      req.body.slug ||
      (await generateUniqueSlug(name, clubSlugExists, {
        fallback: 'club',
      }));
    const club = await createClub({
      name,
      slug,
      description,
      campusId,
      instagramUrl,
      whatsappUrl,
    });
    return res.status(201).json({ club });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isUniqueViolation(err)) {
      return res
        .status(409)
        .json({ error: 'A club with this name or slug already exists' });
    }
    if (isForeignKeyViolation(err)) {
      return res.status(400).json({ error: 'Selected campus does not exist' });
    }
    console.error('Create club failed:', err.message);
    return res.status(500).json({ error: 'Failed to create club' });
  }
}

export async function editClub(req, res) {
  const { name, description, campusId, instagramUrl, whatsappUrl } = req.body;
  const slug = req.body.slug || undefined;
  const isActive = req.body.isActive ?? true;

  try {
    const club = await updateClub(req.params.id, {
      name,
      slug,
      description,
      campusId,
      instagramUrl,
      whatsappUrl,
      isActive,
    });
    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }
    return res.json({ club });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isUniqueViolation(err)) {
      return res
        .status(409)
        .json({ error: 'A club with this name or slug already exists' });
    }
    if (isForeignKeyViolation(err)) {
      return res.status(400).json({ error: 'Selected campus does not exist' });
    }
    console.error('Update club failed:', err.message);
    return res.status(500).json({ error: 'Failed to update club' });
  }
}

export async function toggleClubStatus(req, res) {
  try {
    const club = await setClubActive(req.params.id, req.body.isActive);
    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }
    return res.json({ club });
  } catch (err) {
    console.error('Toggle club status failed:', err.message);
    return res.status(500).json({ error: 'Failed to update club status' });
  }
}

export async function removeClub(req, res) {
  try {
    const club = await deleteClub(req.params.id);
    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }
    return res.json({ ok: true, deleted: club });
  } catch (err) {
    if (isRestrictViolation(err)) {
      return res.status(409).json({
        error:
          'Cannot delete a club that has posts or photo albums. Deactivate it instead.',
      });
    }
    console.error('Delete club failed:', err.message);
    return res.status(500).json({ error: 'Failed to delete club' });
  }
}

export async function assignClubRep(req, res) {
  try {
    const result = await assignRepToClub({
      clubId: req.params.clubId,
      userId: req.body.userId,
    });
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(201).json({ rep: result.rep });
  } catch (err) {
    console.error('Assign club rep failed:', err.message);
    return res.status(500).json({ error: 'Failed to assign club rep' });
  }
}

export async function removeClubRep(req, res) {
  try {
    const result = await removeRepFromClub({
      clubId: req.params.clubId,
      userId: req.params.userId,
    });
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Remove club rep failed:', err.message);
    return res.status(500).json({ error: 'Failed to remove club rep' });
  }
}
