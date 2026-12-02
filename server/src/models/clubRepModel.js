import { ClubRep, Club, User, Post, Album, Photo } from '../db/models/index.js';

// Check whether a user is assigned as a representative of a specific club
export async function isClubRep(userId, clubId) {
  const row = await ClubRep.findOne({
    where: { user_id: userId, club_id: clubId },
    attributes: ['user_id'],
    raw: true,
  });
  return Boolean(row);
}

// List clubs assigned to a specific club representative
export async function findClubsByRep(userId) {
  const clubs = await Club.findAll({
    attributes: ['id', 'name', 'slug', 'campus_id', 'is_active'],
    include: [
      {
        model: User,
        as: 'reps',
        attributes: [],
        through: { attributes: [] },
        where: { id: userId },
        required: true,
      },
    ],
    order: [['name', 'ASC']],
  });

  return clubs.map((club) => ({
    id: club.id,
    name: club.name,
    slug: club.slug,
    campus_id: club.campus_id,
    is_active: club.is_active,
  }));
}

// List all clubs (used when an admin accesses club management routes)
export async function findAllClubs() {
  return Club.findAll({
    attributes: ['id', 'name', 'slug', 'campus_id', 'is_active'],
    order: [['name', 'ASC']],
    raw: true,
  });
}

// Look up which club a post belongs to directly in PostgreSQL
export async function findPostClubId(postId) {
  const post = await Post.findByPk(postId, {
    attributes: ['club_id'],
    raw: true,
  });
  return post ? post.club_id : null;
}

// Look up which club a photo album belongs to directly in PostgreSQL
export async function findAlbumClubId(albumId) {
  const album = await Album.findByPk(albumId, {
    attributes: ['club_id'],
    raw: true,
  });
  return album ? album.club_id : null;
}

// Look up which club a photo belongs to via its parent album in PostgreSQL
export async function findPhotoClubId(photoId) {
  const photo = await Photo.findByPk(photoId, {
    attributes: ['id'],
    include: [
      {
        model: Album,
        as: 'album',
        attributes: ['club_id'],
        required: true,
      },
    ],
  });
  return photo?.album ? photo.album.club_id : null;
}
