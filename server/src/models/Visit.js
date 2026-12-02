import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

const Visit = sequelize.define(
  'Visit',
  {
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
