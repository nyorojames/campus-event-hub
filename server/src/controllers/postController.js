import { createPost, postSlugExists } from '../models/postModel.js';
import { generateUniqueSlug } from '../utils/slugify.js';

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
      // Retry if another request claimed the exact same slug concurrently
      if (err.code === '23505' && attempt < MAX_SLUG_ATTEMPTS) {
        continue;
      }
      if (err.code === '23503') {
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
