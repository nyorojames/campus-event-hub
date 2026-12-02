import { SavedEvent, Post, Club, Campus, Category } from '../db/models/index.js';

/** Check whether postId refers to an active club's published event. */
export async function isPublishedActiveEvent(postId) {
  const post = await Post.findOne({
    where: {
      id: postId,
      type: 'event',
      status: 'published',
    },
    attributes: ['id'],
    include: [
      {
        model: Club,
        as: 'club',
        attributes: [],
        where: { is_active: true },
        required: true,
      },
    ],
  });
  return Boolean(post);
}

/** Save an event bookmark for a user (composite PK prevents duplicates cleanly). */
export async function saveEventForUser(userId, postId) {
  await SavedEvent.bulkCreate([{ user_id: userId, post_id: postId }], {
    ignoreDuplicates: true,
  });
}

/** Remove a saved event bookmark for a user. */
export async function unsaveEventForUser(userId, postId) {
  await SavedEvent.destroy({
    where: { user_id: userId, post_id: postId },
  });
}

/** List all saved published events for a user, ordered soonest-first. */
export async function findSavedEventsByUser(userId) {
  const savedRows = await SavedEvent.findAll({
    where: { user_id: userId },
    attributes: ['created_at'],
    include: [
      {
        model: Post,
        as: 'post',
        where: { type: 'event', status: 'published' },
        required: true,
        attributes: [
          'id',
          'type',
          'title',
          'slug',
          'body',
          'starts_at',
          'venue',
          'open_to_non_members',
          'created_at',
        ],
        include: [
          {
            model: Club,
            as: 'club',
            where: { is_active: true },
            required: true,
            attributes: ['id', 'name', 'slug'],
          },
          {
            model: Campus,
            as: 'campus',
            required: false,
            attributes: ['id', 'name', 'slug'],
          },
          {
            model: Category,
            as: 'category',
            required: false,
            attributes: ['id', 'name', 'slug'],
          },
        ],
      },
    ],
    order: [
      [{ model: Post, as: 'post' }, 'starts_at', 'ASC'],
      [{ model: Post, as: 'post' }, 'id', 'ASC'],
    ],
  });

  return savedRows.map((row) => {
    const plain = row.get({ plain: true });
    const post = plain.post;
    return {
      id: post.id,
      type: post.type,
      title: post.title,
      slug: post.slug,
      body: post.body,
      starts_at: post.starts_at,
      venue: post.venue,
      open_to_non_members: post.open_to_non_members,
      created_at: post.created_at,
      saved_at: plain.created_at,
      club_id: post.club.id,
      club_name: post.club.name,
      club_slug: post.club.slug,
      campus_id: post.campus?.id ?? null,
      campus_name: post.campus?.name ?? null,
      campus_slug: post.campus?.slug ?? null,
      category_id: post.category?.id ?? null,
      category_name: post.category?.name ?? null,
      category_slug: post.category?.slug ?? null,
    };
  });
}
