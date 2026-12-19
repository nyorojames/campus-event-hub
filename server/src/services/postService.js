import { Op, fn } from 'sequelize';
import { Post, Club, User, Category, Campus } from '../models/index.js';

// Tables joined for Rep Panel / admin queries (club, author, category, campus, reviewer)
function buildMetaIncludes({ repUserId = null } = {}) {
  const clubInclude = {
    model: Club,
    as: 'club',
    attributes: ['name', 'slug'],
    required: true,
  };

  if (repUserId !== null) {
    clubInclude.include = [
      {
        model: User,
        as: 'reps',
        attributes: [],
        through: { attributes: [] },
        where: { id: repUserId },
        required: true,
      },
    ];
  }

  return [
    clubInclude,
    {
      model: User,
      as: 'author',
      attributes: ['name'],
      required: true,
    },
    {
      model: Category,
      as: 'category',
      attributes: ['name'],
      required: false,
    },
    {
      model: Campus,
      as: 'campus',
      attributes: ['name', 'slug'],
      required: false,
    },
    {
      model: User,
      as: 'reviewer',
      attributes: ['name'],
      required: false,
    },
  ];
}

// Turn a Sequelize post into a plain object for the Rep Panel / admin
function formatPostWithMeta(postInstance) {
  const plain = postInstance.get({ plain: true });
  return {
    id: plain.id,
    type: plain.type,
    club_id: plain.club_id,
    club_name: plain.club?.name ?? null,
    club_slug: plain.club?.slug ?? null,
    author_id: plain.author_id,
    author_name: plain.author?.name ?? null,
    category_id: plain.category_id ?? null,
    category_name: plain.category?.name ?? null,
    campus_id: plain.campus_id ?? null,
    campus_name: plain.campus?.name ?? null,
    campus_slug: plain.campus?.slug ?? null,
    title: plain.title,
    slug: plain.slug,
    body: plain.body,
    starts_at: plain.starts_at,
    venue: plain.venue,
    open_to_non_members: plain.open_to_non_members,
    status: plain.status,
    reviewed_by: plain.reviewed_by ?? null,
    reviewer_name: plain.reviewer?.name ?? null,
    rejection_reason: plain.rejection_reason,
    created_at: plain.created_at,
  };
}

// Tables joined for public pages; also applies the ?campus= and ?category= filters
function buildPublicIncludes({ campusSlug = null, categorySlug = null } = {}) {
  return [
    {
      model: Club,
      as: "club",
      where: { is_active: true },
      required: true, // the post MUST have a matching club
      attributes: [
        "id",
        "name",
        "slug",
        "description",
        "instagram_url",
        "whatsapp_url",
      ],
    },
    {
      model: Campus,
      as: "campus",
      attributes: ["id", "name", "slug"],
      ...(campusSlug
        ? { where: { slug: campusSlug }, required: true }
        : { required: false }),
    },
    {
      model: Category,
      as: "category",
      attributes: ["id", "name", "slug"],
      ...(categorySlug
        ? { where: { slug: categorySlug }, required: true }
        : { required: false }),
    },
  ];
}

// Turn a Sequelize post into a plain object for public pages
function formatPublicPost(postInstance) {
  const plain = postInstance.get({ plain: true });
  return {
    id: plain.id,
    type: plain.type,
    title: plain.title,
    slug: plain.slug,
    body: plain.body,
    starts_at: plain.starts_at,
    venue: plain.venue,
    open_to_non_members: plain.open_to_non_members,
    created_at: plain.created_at,
    club_id: plain.club.id,
    club_name: plain.club.name,
    club_slug: plain.club.slug,
    club_description: plain.club.description,
    club_instagram_url: plain.club.instagram_url,
    club_whatsapp_url: plain.club.whatsapp_url,
    campus_id: plain.campus?.id ?? null,
    campus_name: plain.campus?.name ?? null,
    campus_slug: plain.campus?.slug ?? null,
    category_id: plain.category?.id ?? null,
    category_name: plain.category?.name ?? null,
    category_slug: plain.category?.slug ?? null,
  };
}

// true if a post already uses this slug
export async function postSlugExists(slug) {
  const post = await Post.findOne({
    where: { slug },
    attributes: ['id'],
    raw: true,
  });
  return Boolean(post);
}

// One post with its club, author, category, campus and reviewer
export async function findPostById(id) {
  const post = await Post.findByPk(id, {
    include: buildMetaIncludes(),
  });
  return post ? formatPostWithMeta(post) : null;
}

// Create a post
export async function createPost({
  type,
  clubId,
  authorId,
  categoryId,
  campusId,
  title,
  slug,
  body,
  startsAt,
  venue,
  openToNonMembers,
  status,
}) {
  const created = await Post.create({
    type,
    club_id: clubId,
    author_id: authorId,
    category_id: categoryId,
    campus_id: campusId,
    title,
    slug,
    body,
    starts_at: startsAt,
    venue,
    open_to_non_members: openToNonMembers,
    status,
  });
  return findPostById(created.id);
}

// Posts for the Rep Panel (admin: all, rep: only their clubs)
export async function findPostsForRep({ userId, isAdmin }) {
  const posts = await Post.findAll({
    include: buildMetaIncludes({ repUserId: isAdmin ? null : userId }),
    order: [
      ['created_at', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  return posts.map(formatPostWithMeta);
}

// Posts for the approval queue (oldest pending first)
export async function findAdminPosts({ status = 'pending' } = {}) {
  const where = status === 'all' ? {} : { status };
  const order =
    status === 'pending'
      ? [
          ['created_at', 'ASC'],
          ['id', 'ASC'],
        ]
      : [
          ['created_at', 'DESC'],
          ['id', 'DESC'],
        ];

  const posts = await Post.findAll({
    where,
    include: buildMetaIncludes(),
    order,
  });
  return posts.map(formatPostWithMeta);
}

// Edit a post (club, author and slug never change)
export async function updatePost(
  id,
  {
    type,
    categoryId,
    campusId,
    title,
    body,
    startsAt,
    venue,
    openToNonMembers,
    status,
    clearReview,
  }
) {
  const post = await Post.findByPk(id);
  if (!post) {
    return null;
  }

  post.type = type;
  post.category_id = categoryId;
  post.campus_id = campusId;
  post.title = title;
  post.body = body;
  post.starts_at = startsAt;
  post.venue = venue;
  post.open_to_non_members = openToNonMembers;
  post.status = status;
  if (clearReview) {
    post.reviewed_by = null;
    post.rejection_reason = null;
  }

  await post.save();
  return findPostById(post.id);
}

// draft/rejected → pending. null = the post was not draft/rejected
export async function submitPost(id) {
  const [updatedCount] = await Post.update(
    {
      status: 'pending',
      reviewed_by: null,
      rejection_reason: null,
    },
    {
      where: {
        id,
        status: { [Op.in]: ['draft', 'rejected'] },
      },
    }
  );
  if (updatedCount === 0) {
    return null;
  }
  return findPostById(id);
}

// pending → published. null = the post was not pending
export async function approvePost({ postId, reviewerId }) {
  const [updatedCount] = await Post.update(
    {
      status: 'published',
      reviewed_by: reviewerId,
      rejection_reason: null,
    },
    {
      where: {
        id: postId,
        status: 'pending',
      },
    }
  );
  if (updatedCount === 0) {
    return null;
  }
  return findPostById(postId);
}

// pending → rejected, with the reason. null = the post was not pending
export async function rejectPost({ postId, reviewerId, reason }) {
  const [updatedCount] = await Post.update(
    {
      status: 'rejected',
      reviewed_by: reviewerId,
      rejection_reason: reason,
    },
    {
      where: {
        id: postId,
        status: 'pending',
      },
    }
  );
  if (updatedCount === 0) {
    return null;
  }
  return findPostById(postId);
}

// Upcoming events for the home page, soonest first
export async function findUpcomingPublishedEvents({
  campusSlug = null,
  categorySlug = null,
} = {}) {
  const posts = await Post.findAll({
    where: {
      type: 'event',
      status: 'published',
      starts_at: { [Op.gte]: fn('NOW') }, // only future events
    },
    include: buildPublicIncludes({ campusSlug, categorySlug }),
    order: [
      ['starts_at', 'ASC'],
      ['id', 'ASC'],
    ],
  });
  return posts.map(formatPublicPost);
}

// One published event by its slug (past events too)
export async function findPublishedEventBySlug(slug) {
  const post = await Post.findOne({
    where: {
      type: "event",
      status: "published",
      slug,
    },
    include: buildPublicIncludes(), // JOIN club, campus, category
  });
  return post ? formatPublicPost(post) : null;
}

// Announcements, newest first
export async function findPublishedAnnouncements({
  campusSlug = null,
  categorySlug = null,
  limit = null,
} = {}) {
  const queryOptions = {
    where: {
      type: 'announcement',
      status: 'published',
    },
    include: buildPublicIncludes({ campusSlug, categorySlug }),
    order: [
      ['created_at', 'DESC'],
      ['id', 'DESC'],
    ],
  };

  if (Number.isInteger(limit) && limit > 0) {
    queryOptions.limit = limit;
  }

  const posts = await Post.findAll(queryOptions);
  return posts.map(formatPublicPost);
}

// One published announcement by its slug
export async function findPublishedAnnouncementBySlug(slug) {
  const post = await Post.findOne({
    where: {
      type: 'announcement',
      status: 'published',
      slug,
    },
    include: buildPublicIncludes(),
  });
  return post ? formatPublicPost(post) : null;
}

// Upcoming events of one club
export async function findUpcomingPublishedEventsByClubId(clubId) {
  const posts = await Post.findAll({
    where: {
      club_id: clubId,
      type: 'event',
      status: 'published',
      starts_at: { [Op.gte]: fn('NOW') },
    },
    include: buildPublicIncludes(),
    order: [
      ['starts_at', 'ASC'],
      ['id', 'ASC'],
    ],
  });
  return posts.map(formatPublicPost);
}

// Past events of one club, newest first
export async function findPastPublishedEventsByClubId(clubId) {
  const posts = await Post.findAll({
    where: {
      club_id: clubId,
      type: 'event',
      status: 'published',
      starts_at: { [Op.lt]: fn('NOW') }, // already started: starts_at < NOW()
    },
    include: buildPublicIncludes(),
    order: [
      ['starts_at', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  return posts.map(formatPublicPost);
}

// Announcements of one club, newest first
export async function findPublishedAnnouncementsByClubId(clubId) {
  const posts = await Post.findAll({
    where: {
      club_id: clubId,
      type: 'announcement',
      status: 'published',
    },
    include: buildPublicIncludes(),
    order: [
      ['created_at', 'DESC'],
      ['id', 'DESC'],
    ],
  });
  return posts.map(formatPublicPost);
}
