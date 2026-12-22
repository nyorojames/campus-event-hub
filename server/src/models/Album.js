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
    },
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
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
