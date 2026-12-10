import { Album, Club, Post, Photo, User } from '../models/index.js';

const ALBUM_PHOTO_ORDER = [
  [{ model: Photo, as: 'photos' }, 'created_at', 'ASC'],
  [{ model: Photo, as: 'photos' }, 'id', 'ASC'],
];

function buildAlbumIncludes({ activeClubOnly = false, repUserId = null } = {}) {
  const clubInclude = {
    model: Club,
    as: 'club',
    attributes: ['id', 'name', 'slug'],
    required: true,
    ...(activeClubOnly ? { where: { is_active: true } } : {}),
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
      model: Post,
      as: 'post',
      attributes: ['id', 'title', 'slug'],
      required: false,
    },
    {
      model: Photo,
      as: 'photos',
      attributes: ['id', 'album_id', 'path', 'caption', 'created_at'],
      required: false,
    },
  ];
}

function formatAlbum(albumInstance, { includePhotos = false } = {}) {
  const plain = albumInstance.get({ plain: true });
  const photos = (plain.photos || []).map((photo) => ({
    id: photo.id,
    album_id: photo.album_id,
    path: photo.path,
    caption: photo.caption,
    created_at: photo.created_at,
  }));

  const formatted = {
    id: plain.id,
    club_id: plain.club_id,
    club_name: plain.club?.name ?? null,
    club_slug: plain.club?.slug ?? null,
    post_id: plain.post_id ?? null,
    post_title: plain.post?.title ?? null,
    post_slug: plain.post?.slug ?? null,
    title: plain.title,
    slug: plain.slug,
    created_at: plain.created_at,
    photo_count: photos.length,
    cover_photo_path: photos[0]?.path ?? null,
  };

  if (includePhotos) {
    formatted.photos = photos;
  }

  return formatted;
}

/** Return true if an album with this slug already exists in PostgreSQL. */
export async function albumSlugExists(slug) {
  const album = await Album.findOne({
    where: { slug },
    attributes: ['id'],
    raw: true,
  });
  return Boolean(album);
}

/** Look up a single album with club, optional event, photo count, and cover photo. */
export async function findAlbumById(id) {
  const album = await Album.findByPk(id, {
    include: buildAlbumIncludes(),
    order: ALBUM_PHOTO_ORDER,
  });
  return album ? formatAlbum(album) : null;
}

/** List albums visible in Rep Panel (all for admin, assigned clubs only for club_rep) with photos. */
export async function findAlbumsForRep(user) {
  const albums = await Album.findAll({
    include: buildAlbumIncludes({
      repUserId: user.role === 'admin' ? null : user.id,
    }),
    order: [
      ['created_at', 'DESC'],
      ['id', 'DESC'],
      ...ALBUM_PHOTO_ORDER,
    ],
  });

  return albums.map((album) => formatAlbum(album, { includePhotos: true }));
}

/** List public albums for a specific active club, newest-first. */
export async function findPublicAlbumsByClubId(clubId) {
  const albums = await Album.findAll({
    where: { club_id: clubId },
    include: buildAlbumIncludes({ activeClubOnly: true }),
    order: [
      ['created_at', 'DESC'],
      ['id', 'DESC'],
      ...ALBUM_PHOTO_ORDER,
    ],
  });

  return albums.map((album) => formatAlbum(album));
}

/** Fetch a public album (for an active club) and all its ordered photos by slug. */
export async function findPublicAlbumBySlug(slug) {
  const album = await Album.findOne({
    where: { slug },
    include: buildAlbumIncludes({ activeClubOnly: true }),
    order: ALBUM_PHOTO_ORDER,
  });
  if (!album) {
    return null;
  }

  const withPhotos = formatAlbum(album, { includePhotos: true });
  const { photos, ...albumMeta } = withPhotos;
  return { album: albumMeta, photos };
}

/** Create a photo album for a club (optionally linked to one of its posts). */
export async function createAlbum({ clubId, postId = null, title, slug }) {
  const created = await Album.create({
    club_id: clubId,
    post_id: postId,
    title,
    slug,
  });
  return findAlbumById(created.id);
}

/** Delete an album (CASCADE deletes photo rows) and return stored disk paths for cleanup. */
export async function deleteAlbum(albumId) {
  const album = await Album.findByPk(albumId, {
    attributes: ['id'],
    include: [{ model: Photo, as: 'photos', attributes: ['path'] }],
  });
  if (!album) {
    return null;
  }

  const photoPaths = (album.photos || []).map((photo) => photo.path);
  await album.destroy();
  return {
    deleted: true,
    photoPaths,
  };
}

/** Insert uploaded photo records in order into an album and return the created rows. */
export async function createPhotos(albumId, items) {
  const created = await Photo.bulkCreate(
    items.map((item) => ({
      album_id: albumId,
      path: item.path,
      caption: item.caption,
    })),
    { validate: true, returning: true }
  );

  return created.map((photo) => ({
    id: photo.id,
    album_id: photo.album_id,
    path: photo.path,
    caption: photo.caption,
    created_at: photo.created_at,
  }));
}

/** Delete a single photo row and return its stored path so the file can be removed from disk. */
export async function deletePhoto(photoId) {
  const photo = await Photo.findByPk(photoId, {
    attributes: ['id', 'album_id', 'path'],
  });
  if (!photo) {
    return null;
  }

  const summary = {
    id: photo.id,
    album_id: photo.album_id,
    path: photo.path,
  };
  await photo.destroy();
  return summary;
}

/** Rename an album. The slug stays the same so existing links keep working. */
export async function updateAlbumTitle(albumId, title) {
  const [updatedCount] = await Album.update({ title }, { where: { id: albumId } });
  return updatedCount === 0 ? null : findAlbumById(albumId);
}

/** Change (or clear) a photo's caption. */
export async function updatePhotoCaption(photoId, caption) {
  const photo = await Photo.findByPk(photoId);
  if (!photo) {
    return null;
  }
  photo.caption = caption || null;
  await photo.save();
  return {
    id: photo.id,
    album_id: photo.album_id,
    path: photo.path,
    caption: photo.caption,
  };
}
