import { ClubRep, Club, User, Post, Album, Photo } from '../models/index.js';

// true if this user is a rep of this club
export async function isClubRep(userId, clubId) {
  const row = await ClubRep.findOne({
    where: { user_id: userId, club_id: clubId },
    attributes: ['user_id'],
    raw: true,
  });
  return Boolean(row);
}

// The clubs this user is a rep of
export async function findClubsByRep(userId) {
  return Club.findAll({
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
    raw: true, // plain objects, not Sequelize models
  });
}

// Which club owns this post?
export async function findPostClubId(postId) {
  const post = await Post.findByPk(postId, {
    attributes: ['club_id'],
    raw: true,
  });
  return post ? post.club_id : null;
}

// Which club owns this album?
export async function findAlbumClubId(albumId) {
  const album = await Album.findByPk(albumId, {
    attributes: ['club_id'],
    raw: true,
  });
  return album ? album.club_id : null;
}

// Which club owns this photo? (photo → album → club)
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
