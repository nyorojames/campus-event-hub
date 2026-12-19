import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `visits` table: one row per day with that day's visit count
const Visit = sequelize.define(
  'Visit',
  {
    // The date, e.g. 2026-12-18 (one row per day)
    day: {
      type: DataTypes.DATEONLY,
      primaryKey: true,
      allowNull: false,
    },
    count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        isInt: true,
        min: 0,
      },
    },
  },
  {
    tableName: 'visits',
    timestamps: false,
  }
);

export default Visit;
