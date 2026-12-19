import { findUserById } from '../services/userService.js';
import {
  findAlbumClubId,
  findPhotoClubId,
  findPostClubId,
  isClubRep,
} from '../services/clubRepService.js';

// "42" → 42; anything that is not a whole number above 0 → null
function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

// 1. Must be logged in. Loads the user from the database into req.user
export async function requireLogin(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'Login required' });
  }

  try {
    const user = await findUserById(req.session.userId);
    if (!user) {
      // The user was deleted: treat them as logged out
      req.session.destroy(() => {});
      return res.status(401).json({ error: 'Login required' });
    }

    req.user = user;
    return next();
  } catch (err) {
    console.error('requireLogin failed:', err.message);
    return res.status(500).json({ error: 'Authentication check failed' });
  }
}

// 2. Must have one of the given roles, e.g. requireRole('admin')
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Login required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: 'You do not have permission to perform this action' });
    }

    return next();
  };
}

// The four functions below find which club a request is about
// (requireClubOwnership calls one of them).

// New post or album: the club ID is in the form data
export async function getClubIdFromBody(req) {
  const clubId = parsePositiveInt(req.body?.clubId);
  if (!clubId) {
    return { status: 400, error: 'Invalid club ID' };
  }
  return { clubId };
}

export async function getClubIdFromPostParam(req) {
  const postId = parsePositiveInt(req.params.postId);
  if (!postId) {
    return { status: 400, error: 'Invalid post ID' };
  }
  // Ask the database which club owns the post (never trust the request for this)
  const clubId = await findPostClubId(postId);
  if (!clubId) {
    return { status: 404, error: 'Post not found' };
  }
  return { clubId };
}

// Album in the URL → its club
export async function getClubIdFromAlbumParam(req) {
  const albumId = parsePositiveInt(req.params.albumId);
  if (!albumId) {
    return { status: 400, error: 'Invalid album ID' };
  }
  const clubId = await findAlbumClubId(albumId);
  if (!clubId) {
    return { status: 404, error: 'Album not found' };
  }
  return { clubId };
}

// Photo in the URL → its album → its club
export async function getClubIdFromPhotoParam(req) {
  const photoId = parsePositiveInt(req.params.photoId);
  if (!photoId) {
    return { status: 400, error: 'Invalid photo ID' };
  }
  const clubId = await findPhotoClubId(photoId);
  if (!clubId) {
    return { status: 404, error: 'Photo not found' };
  }
  return { clubId };
}

// 3. Must be an admin, or a rep of the club the request is about
export function requireClubOwnership(resolveClubId) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Login required' });
    }

    // Students can never manage clubs
    if (req.user.role !== 'admin' && req.user.role !== 'club_rep') {
      return res
        .status(403)
        .json({ error: 'Club representative access required' });
    }

    try {
      const resolved = await resolveClubId(req);
      if (resolved.error) {
        return res.status(resolved.status).json({ error: resolved.error });
      }

      req.clubId = resolved.clubId;

      // Admins can manage every club
      if (req.user.role === 'admin') {
        return next();
      }

      // Reps only their own clubs (a row in club_reps)
      const ownsClub = await isClubRep(req.user.id, resolved.clubId);
      if (!ownsClub) {
        return res
          .status(403)
          .json({ error: 'You can only manage your own club' });
      }

      return next();
    } catch (err) {
      console.error('requireClubOwnership failed:', err.message);
      return res.status(500).json({ error: 'Ownership check failed' });
    }
  };
}
