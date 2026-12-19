import sequelize from '../db/sequelize.js';
import User from './User.js';
import Campus from './Campus.js';
import Category from './Category.js';
import Club from './Club.js';
import ClubRep from './ClubRep.js';
import Post from './Post.js';
import Album from './Album.js';
import Photo from './Photo.js';
import SavedEvent from './SavedEvent.js';
import Visit from './Visit.js';
import VisitorIp from './VisitorIp.js';

// Relations between the tables. They let us write `include: [{ model: Club, as: 'club' }]`
// to get joined data in one query. `as` is the name we use in those includes.

// Campus <-> Club
Campus.hasMany(Club, {
  foreignKey: { name: 'campus_id', allowNull: false },
  as: 'clubs',
  onDelete: 'RESTRICT',
});
Club.belongsTo(Campus, {
  foreignKey: { name: 'campus_id', allowNull: false },
  as: 'campus',
  onDelete: 'RESTRICT',
});

// User <-> Club (many-to-many via club_reps)
User.belongsToMany(Club, {
  through: ClubRep,
  foreignKey: 'user_id',
  otherKey: 'club_id',
  as: 'clubs',
  onDelete: 'CASCADE',
});
Club.belongsToMany(User, {
  through: ClubRep,
  foreignKey: 'club_id',
  otherKey: 'user_id',
  as: 'reps',
  onDelete: 'CASCADE',
});
ClubRep.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
  onDelete: 'CASCADE',
});
ClubRep.belongsTo(Club, {
  foreignKey: 'club_id',
  as: 'club',
  onDelete: 'CASCADE',
});

// Club <-> Post
Club.hasMany(Post, {
  foreignKey: { name: 'club_id', allowNull: false },
  as: 'posts',
  onDelete: 'RESTRICT',
});
Post.belongsTo(Club, {
  foreignKey: { name: 'club_id', allowNull: false },
  as: 'club',
  onDelete: 'RESTRICT',
});

// User (author / reviewer) <-> Post
User.hasMany(Post, {
  foreignKey: { name: 'author_id', allowNull: false },
  as: 'authoredPosts',
  onDelete: 'RESTRICT',
});
Post.belongsTo(User, {
  foreignKey: { name: 'author_id', allowNull: false },
  as: 'author',
  onDelete: 'RESTRICT',
});
User.hasMany(Post, {
  foreignKey: { name: 'reviewed_by', allowNull: true },
  as: 'reviewedPosts',
  onDelete: 'SET NULL',
});
Post.belongsTo(User, {
  foreignKey: { name: 'reviewed_by', allowNull: true },
  as: 'reviewer',
  onDelete: 'SET NULL',
});

// Category <-> Post
Category.hasMany(Post, {
  foreignKey: { name: 'category_id', allowNull: true },
  as: 'posts',
  onDelete: 'SET NULL',
});
Post.belongsTo(Category, {
  foreignKey: { name: 'category_id', allowNull: true },
  as: 'category',
  onDelete: 'SET NULL',
});

// Campus <-> Post
Campus.hasMany(Post, {
  foreignKey: { name: 'campus_id', allowNull: true },
  as: 'posts',
  onDelete: 'RESTRICT',
});
Post.belongsTo(Campus, {
  foreignKey: { name: 'campus_id', allowNull: true },
  as: 'campus',
  onDelete: 'RESTRICT',
});

// Club / Post <-> Album <-> Photo
Club.hasMany(Album, {
  foreignKey: { name: 'club_id', allowNull: false },
  as: 'albums',
  onDelete: 'RESTRICT',
});
Album.belongsTo(Club, {
  foreignKey: { name: 'club_id', allowNull: false },
  as: 'club',
  onDelete: 'RESTRICT',
});
Post.hasMany(Album, {
  foreignKey: { name: 'post_id', allowNull: true },
  as: 'albums',
  onDelete: 'SET NULL',
});
Album.belongsTo(Post, {
  foreignKey: { name: 'post_id', allowNull: true },
  as: 'post',
  onDelete: 'SET NULL',
});
Album.hasMany(Photo, {
  foreignKey: { name: 'album_id', allowNull: false },
  as: 'photos',
  onDelete: 'CASCADE',
});
Photo.belongsTo(Album, {
  foreignKey: { name: 'album_id', allowNull: false },
  as: 'album',
  onDelete: 'CASCADE',
});

// User <-> Post (many-to-many via saved_events)
User.belongsToMany(Post, {
  through: SavedEvent,
  foreignKey: 'user_id',
  otherKey: 'post_id',
  as: 'savedEvents',
  onDelete: 'CASCADE',
});
Post.belongsToMany(User, {
  through: SavedEvent,
  foreignKey: 'post_id',
  otherKey: 'user_id',
  as: 'savedByUsers',
  onDelete: 'CASCADE',
});
SavedEvent.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
  onDelete: 'CASCADE',
});
SavedEvent.belongsTo(Post, {
  foreignKey: 'post_id',
  as: 'post',
  onDelete: 'CASCADE',
});

export {
  sequelize,
  User,
  Campus,
  Category,
  Club,
  ClubRep,
  Post,
  Album,
  Photo,
  SavedEvent,
  Visit,
  VisitorIp,
};
