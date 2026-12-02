import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

const Photo = sequelize.define(
  'Photo',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    album_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'albums', key: 'id' },
      onDelete: 'CASCADE',
    },
    path: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Photo path is required' },
      },
    },
    caption: {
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
    tableName: 'photos',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [{ name: 'idx_photos_album', fields: ['album_id'] }],
  }
);

export default Photo;
