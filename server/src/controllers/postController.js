import {
  approvePost,
  countPendingPosts,
  createPost,
  findPendingPosts,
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
import { cleanSlug, generateUniqueSlug } from '../utils/slugify.js';
import {
  isForeignKeyViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

// POST /api/posts — rep creates an event or announcement
export async function addPost(req, res) {
  const { type, title, body, categoryId = null, campusId = null } = req.body;
  const openToNonMembers = req.body.openToNonMembers ?? true;
  const status = req.body.status || 'pending';
  // Only events have a date and a venue
  const startsAt = type === 'event' ? req.body.startsAt : null;
  const venue = type === 'event' ? req.body.venue : null;

  try {
    // "Kış Futsal Turnuvası" → "kis-futsal-turnuvasi" (or "-2", "-3" if already taken)
    const slug = await generateUniqueSlug(title, postSlugExists);
    const post = await createPost({
      type,
      // req.clubId was checked by requireClubOwnership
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
    if (isForeignKeyViolation(err)) {
      return res
        .status(400)
        .json({ error: 'Selected club, campus, or category does not exist' });
    }
    console.error('Create post failed:', err.message);
    return res.status(500).json({ error: 'Failed to create post' });
  }
}

// GET /api/rep/posts — the rep's posts (admins get all posts)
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

// PUT /api/posts/:postId — edit a post (a published post goes back to "pending")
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

    // Decide the new status:
    // - published → pending (must be approved again)
    // - otherwise the status the rep chose (draft/pending), or keep the old one
    let nextStatus;
    let clearReview;
    if (existing.status === 'published') {
      // An edited post must be approved again before it is public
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

// POST /api/posts/:postId/submit — send a draft or rejected post to the admin
export async function submitPostForApproval(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Only works if the post is a draft or was rejected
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

// GET /api/admin/posts — the approval queue (pending posts only)
export async function listPendingPosts(req, res) {
  try {
    const posts = await findPendingPosts();
    return res.json({ posts });
  } catch (err) {
    console.error('List pending posts failed:', err.message);
    return res.status(500).json({ error: 'Failed to load approval queue' });
  }
}

// GET /api/admin/pending-count — the number on the admin bar
export async function getPendingCount(req, res) {
  try {
    const count = await countPendingPosts();
    return res.json({ count });
  } catch (err) {
    console.error('Count pending posts failed:', err.message);
    return res.status(500).json({ error: 'Failed to count pending posts' });
  }
}

// POST /api/admin/posts/:postId/approve — publish a pending post
export async function approvePostHandler(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Only works if the post is pending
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

// POST /api/admin/posts/:postId/reject — reject a pending post, with a reason
export async function rejectPostHandler(req, res) {
  try {
    const existing = await findPostById(req.params.postId);
    if (!existing) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Only works if the post is pending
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

// GET /api/events — upcoming events (?campus= and ?category= filters)
export async function listPublicEvents(req, res) {
  const campusSlug = cleanSlug(req.query.campus);
  const categorySlug = cleanSlug(req.query.category);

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

// GET /api/events/:slug — one event
export async function getPublicEventBySlug(req, res) {
  const slug = cleanSlug(req.params.slug);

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

// GET /api/announcements — published announcements (?campus=, ?category=, ?limit=)
export async function listPublicAnnouncements(req, res) {
  const campusSlug = cleanSlug(req.query.campus);
  const categorySlug = cleanSlug(req.query.category);

  // ?limit=3 → at most 3 (never more than 50); missing or invalid → no limit
  const requested = parseInt(req.query.limit, 10);
  const limit = requested > 0 ? Math.min(requested, 50) : null;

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

// GET /api/announcements/:slug — one announcement
export async function getPublicAnnouncementBySlug(req, res) {
  const slug = cleanSlug(req.params.slug);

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
