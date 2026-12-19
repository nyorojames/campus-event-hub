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
      validate: {
        notEmpty: { msg: 'Campus name is required' },
        len: {
          args: [2, 100],
          msg: 'Campus name must be between 2 and 100 characters',
        },
      },
    },
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Campus slug is required' },
        is: {
          args: /^[a-z0-9-]+$/,
          msg: 'Slug may contain only lowercase letters, numbers, and hyphens',
        },
      },
    },
  },
  {
    tableName: 'campuses',
    timestamps: false,
  }
);

export default Campus;
