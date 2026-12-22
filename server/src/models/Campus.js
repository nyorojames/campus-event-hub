import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `campuses` table: Ballıca, Canik, Kavak
const Campus = sequelize.define(
  'Campus',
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
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
    },
  },
  {
    tableName: 'campuses',
    timestamps: false,
  }
);

export default Campus;
