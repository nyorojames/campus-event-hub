import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

const SavedEvent = sequelize.define(
  'SavedEvent',
  {
    user_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    post_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: 'posts', key: 'id' },
      onDelete: 'CASCADE',
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'saved_events',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
  }
);

export default SavedEvent;
