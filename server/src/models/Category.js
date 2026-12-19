import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `categories` table: e.g. Spor, Kültür & Sanat
const Category = sequelize.define(
  'Category',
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
        notEmpty: { msg: 'Category name is required' },
        len: {
          args: [2, 100],
          msg: 'Category name must be between 2 and 100 characters',
        },
      },
    },
    slug: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Category slug is required' },
        is: {
          args: /^[a-z0-9-]+$/,
          msg: 'Slug may contain only lowercase letters, numbers, and hyphens',
        },
      },
    },
  },
  {
    tableName: 'categories',
    timestamps: false,
  }
);

export default Category;
