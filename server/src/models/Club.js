import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `clubs` table
const Club = sequelize.define(
  'Club',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Club name is required' },
        len: {
          args: [2, 120],
          msg: 'Club name must be between 2 and 120 characters',
        },
      },
    },
    // URL name made from the club name, e.g. /clubs/doga-ve-spor
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Club slug is required' },
        is: {
          args: /^[a-z0-9-]+$/,
          msg: 'Slug may contain only lowercase letters, numbers, and hyphens',
        },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    // Every club belongs to one campus (RESTRICT: a campus with clubs cannot be deleted)
    campus_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'campuses', key: 'id' },
      onDelete: 'RESTRICT',
    },
    instagram_url: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        isUrl: {
          args: { protocols: ['http', 'https'], require_protocol: true },
          msg: 'Instagram URL must be a valid http(s) URL',
        },
      },
    },
    whatsapp_url: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        isUrl: {
          args: { protocols: ['http', 'https'], require_protocol: true },
          msg: 'WhatsApp URL must be a valid http(s) URL',
        },
      },
    },
    // false = hidden from the public pages
    is_active: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'clubs',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    indexes: [
      { name: 'idx_clubs_active_campus', fields: ['is_active', 'campus_id'] },
    ],
  }
);

export default Club;
