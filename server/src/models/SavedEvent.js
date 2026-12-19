import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `saved_events` table: which user saved which event.
// (user_id, post_id) together are the key, so the same event cannot be saved twice.
const SavedEvent = sequelize.define(
  'SavedEvent',
  {
    // Deleting a user or a post also deletes these rows (CASCADE)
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
