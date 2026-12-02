import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

const Post = sequelize.define(
  'Post',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    type: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        isIn: {
          args: [['event', 'announcement']],
          msg: 'Post type must be event or announcement',
        },
      },
    },
    club_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'clubs', key: 'id' },
      onDelete: 'RESTRICT',
    },
    author_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'RESTRICT',
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'categories', key: 'id' },
      onDelete: 'SET NULL',
    },
    campus_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'campuses', key: 'id' },
      onDelete: 'RESTRICT',
    },
    title: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Post title is required' },
        len: {
          args: [3, 200],
          msg: 'Title must be between 3 and 200 characters',
        },
      },
    },
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
        is: /^[a-z0-9-]+$/,
      },
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Post body is required' },
      },
    },
    starts_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    venue: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    open_to_non_members: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    status: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: 'draft',
      validate: {
        isIn: {
          args: [['draft', 'pending', 'published', 'rejected']],
          msg: 'Invalid post status',
        },
      },
    },
    reviewed_by: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'posts',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [
      {
        name: 'idx_posts_public_events',
        fields: ['type', 'status', 'starts_at'],
      },
      { name: 'idx_posts_club_status', fields: ['club_id', 'status'] },
      { name: 'idx_posts_status_created', fields: ['status', 'created_at'] },
    ],
  }
);

export default Post;
