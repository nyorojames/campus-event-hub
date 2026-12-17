import {
  approvePost,
  createPost,
  findAdminPosts,
  findPostById,
  findPostsForRep,
  findPublishedAnnouncementBySlug,
  findPublishedAnnouncements,
  findPublishedEventBySlug,
  findUpcomingPublishedEvents,
  postSlugExists,
  rejectPost,
  submitPost,
  updatePost,
} from '../services/postService.js';
import { generateUniqueSlug } from '../utils/slugify.js';
import {
  isUniqueViolation,
  isForeignKeyViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

const MAX_SLUG_ATTEMPTS = 3;

/** Create an event or announcement post for the verified club with a unique Turkish-safe slug. */
export async function addPost(req, res) {
  const { type, title, body, categoryId = null, campusId = null } = req.body;
  const openToNonMembers = req.body.openToNonMembers ?? true;
  const status = req.body.status || 'pending';
  const startsAt = type === 'event' ? req.body.startsAt : null;
  const venue = type === 'event' ? req.body.venue : null;

  for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt += 1) {
    try {
      const slug = await generateUniqueSlug(title, postSlugExists);
      const post = await createPost({
        type,
        clubId: req.clubId,
        authorId: req.user.id,
        categoryId,
        campusId,
        title,
        slug,
        body,
        startsAt,
        venue,
        openToNonMembers,
        status,
      });
      return res.status(201).json({ post });
    } catch (err) {
      if (isValidationError(err)) {
        return res.status(400).json({ error: getValidationErrorMessage(err) });
      }
      // Retry if another request claimed the exact same slug concurrently
      if (isUniqueViolation(err) && attempt < MAX_SLUG_ATTEMPTS) {
        continue;
      }
      if (isForeignKeyViolation(err)) {
        return res
          .status(400)
          .json({ error: 'Selected club, campus, or category does not exist' });
      }
      console.error('Create post failed:', err.message);
      return res.status(500).json({ error: 'Failed to create post' });
    }
  }

  return res.status(500).json({ error: 'Failed to generate unique slug' });
}

/** List posts belonging to clubs managed by the logged-in rep (or all posts for an admin). */
export async function listRepPosts(req, res) {
  try {
    const posts = await findPostsForRep({
      userId: req.user.id,
      isAdmin: req.user.role === 'admin',
    });
    return res.json({ posts });
  } catch (err) {
    console.error('List rep posts failed:', err.message);
    return res.status(500).json({ error: 'Failed to load club posts' });
  }
}

/** Edit an existing post. Editing a published post always returns it to pending for re-approval. */
export async function editPost(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const { type, title, body, categoryId = null, campusId = null } = req.body;
    const openToNonMembers =
      req.body.openToNonMembers ?? existing.open_to_non_members;
    const startsAt = type === 'event' ? req.body.startsAt : null;
    const venue = type === 'event' ? req.body.venue : null;

    let nextStatus;
    let clearReview;
    if (existing.status === 'published') {
      // Published edits cannot go live without re-review by an admin
      nextStatus = 'pending';
      clearReview = true;
    } else if (req.body.status) {
      nextStatus = req.body.status;
      clearReview = nextStatus === 'pending';
    } else {
      nextStatus = existing.status;
      clearReview = false;
    }

    const post = await updatePost(req.params.postId, {
      type,
      categoryId,
      campusId,
      title,
      body,
      startsAt,
      venue,
      openToNonMembers,
      status: nextStatus,
      clearReview,
    });

    return res.json({ post });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    if (isForeignKeyViolation(err)) {
      return res
        .status(400)
        .json({ error: 'Selected campus or category does not exist' });
    }
    console.error('Update post failed:', err.message);
    return res.status(500).json({ error: 'Failed to update post' });
  }
}

/** Submit a draft or rejected post to the admin approval queue. */
export async function submitPostForApproval(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const updated = await submitPost(req.params.postId);
    if (!updated) {
      return res.status(409).json({
        error: 'Only draft or rejected posts can be submitted for approval',
      });
    }
    return res.json({ post: updated });
  } catch (err) {
    console.error('Submit post failed:', err.message);
    return res.status(500).json({ error: 'Failed to submit post' });
  }
}

/** List posts for the admin approval queue (defaults to pending). */
export async function listAdminPosts(req, res) {
  const status = req.query.status || 'pending';

  try {
    const posts = await findAdminPosts({ status });
    return res.json({ posts });
  } catch (err) {
    console.error('List admin posts failed:', err.message);
    return res.status(500).json({ error: 'Failed to load approval queue' });
  }
}

/** Approve a pending post (admin only). */
export async function approvePostHandler(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const updated = await approvePost({
      postId: req.params.postId,
      reviewerId: req.user.id,
    });
    if (!updated) {
      return res
        .status(409)
        .json({ error: 'Only pending posts can be approved' });
    }
    return res.json({ post: updated });
  } catch (err) {
    console.error('Approve post failed:', err.message);
    return res.status(500).json({ error: 'Failed to approve post' });
  }
}

/** Reject a pending post with a mandatory reason (admin only). */
export async function rejectPostHandler(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const updated = await rejectPost({
      postId: req.params.postId,
      reviewerId: req.user.id,
      reason: req.body.reason,
    });
    if (!updated) {
      return res
        .status(409)
        .json({ error: 'Only pending posts can be rejected' });
    }
    return res.json({ post: updated });
  } catch (err) {
    console.error('Reject post failed:', err.message);
    return res.status(500).json({ error: 'Failed to reject post' });
  }
}

/** Public list of upcoming published events (filterable by campus & category slug). */
export async function listPublicEvents(req, res) {
  const campusSlug =
    typeof req.query.campus === "string" && req.query.campus.trim()
      ? req.query.campus.trim().toLowerCase()
      : null;
  const categorySlug =
    typeof req.query.category === "string" && req.query.category.trim() // a non-empty string?
      ? req.query.category.trim().toLowerCase() // yes → clean it
      : null; // no → no filter

  try {
    const events = await findUpcomingPublishedEvents({
      campusSlug,
      categorySlug,
    });
    return res.json({ events });
  } catch (err) {
    console.error("List public events failed:", err.message);
    return res.status(500).json({ error: "Failed to load events" });
  }
}

/** Public detail endpoint for a published event fetched by its URL slug. */
export async function getPublicEventBySlug(req, res) {
  const slug =
    typeof req.params.slug === 'string'
      ? req.params.slug.trim().toLowerCase()
      : '';

  if (!slug) {
    return res.status(404).json({ error: 'Event not found' });
  }

  try {
    const event = await findPublishedEventBySlug(slug);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }
    return res.json({ event });
  } catch (err) {
    console.error('Get public event failed:', err.message);
    return res.status(500).json({ error: 'Failed to load event' });
  }
}

/** Public list of published announcements (filterable by campus, category, and optional limit). */
export async function listPublicAnnouncements(req, res) {
  const campusSlug =
    typeof req.query.campus === 'string' && req.query.campus.trim()
      ? req.query.campus.trim().toLowerCase()
      : null;
  const categorySlug =
    typeof req.query.category === 'string' && req.query.category.trim()
      ? req.query.category.trim().toLowerCase()
      : null;

  let limit = null;
  if (req.query.limit !== undefined && String(req.query.limit).trim() !== '') {
    const parsed = Number(String(req.query.limit).trim());
    if (Number.isInteger(parsed) && parsed >= 1) {
      limit = Math.min(parsed, 50);
    }
  }

  try {
    const announcements = await findPublishedAnnouncements({
      campusSlug,
      categorySlug,
      limit,
    });
    return res.json({ announcements });
  } catch (err) {
    console.error('List public announcements failed:', err.message);
    return res.status(500).json({ error: 'Failed to load announcements' });
  }
}

/** Public detail endpoint for a published announcement fetched by its URL slug. */
export async function getPublicAnnouncementBySlug(req, res) {
  const slug =
    typeof req.params.slug === 'string'
      ? req.params.slug.trim().toLowerCase()
      : '';

  if (!slug) {
    return res.status(404).json({ error: 'Announcement not found' });
  }

  try {
    const announcement = await findPublishedAnnouncementBySlug(slug);
    if (!announcement) {
      return res.status(404).json({ error: 'Announcement not found' });
    }
    return res.json({ announcement });
  } catch (err) {
    console.error('Get public announcement failed:', err.message);
    return res.status(500).json({ error: 'Failed to load announcement' });
  }
}
