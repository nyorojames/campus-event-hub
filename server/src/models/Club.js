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
    },
    // URL name made from the club name, e.g. /clubs/doga-ve-spor
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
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
    },
    whatsapp_url: {
      type: DataTypes.TEXT,
      allowNull: true,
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
