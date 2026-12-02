import { findUserById } from '../services/userService.js';
import {
  findAlbumClubId,
  findPhotoClubId,
  findPostClubId,
  isClubRep,
} from '../services/clubRepService.js';

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

// 1. Require a valid logged-in session; attaches fresh req.user from Postgres
export async function requireLogin(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ error: 'Login required' });
  }

  try {
    const user = await findUserById(req.session.userId);
    if (!user) {
      // Stale session for a deleted user — treat as logged out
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

// 2. Require the logged-in user's role to be in allowedRoles (must run after requireLogin)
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

// Resolvers that tell requireClubOwnership where to get the target club's ID
export async function getClubIdFromParam(req) {
  const clubId = parsePositiveInt(req.params.clubId);
  if (!clubId) {
    return { status: 400, error: 'Invalid club ID' };
  }
  return { clubId };
}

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
  // Never trust clubId from req.body when editing an existing post — query Postgres
  const clubId = await findPostClubId(postId);
  if (!clubId) {
    return { status: 404, error: 'Post not found' };
  }
  return { clubId };
}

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

// 3. Require admin OR a club_rep assigned to the target club (must run after requireLogin)
export function requireClubOwnership(resolveClubId) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Login required' });
    }

    // Block regular students before checking whether a resource exists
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

      // Admins can manage any club's posts and albums
      if (req.user.role === 'admin') {
        return next();
      }

      // Club reps can only touch clubs they are linked to in `club_reps`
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
