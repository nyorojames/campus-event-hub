import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `albums` table: a photo album of a club
const Album = sequelize.define(
  'Album',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    club_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'clubs', key: 'id' },
      onDelete: 'RESTRICT',
    },
    // Optional link to one of the club's events
    post_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'posts', key: 'id' },
      onDelete: 'SET NULL',
    },
    title: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Album title is required' },
        len: {
          args: [2, 160],
          msg: 'Album title must be between 2 and 160 characters',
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
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'albums',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [{ name: 'idx_albums_club', fields: ['club_id'] }],
  }
);

export default Album;
