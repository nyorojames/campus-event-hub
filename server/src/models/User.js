import bcrypt from 'bcrypt';
import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// bcrypt strength: higher = slower to crack (and slower for us)
const SALT_ROUNDS = 10;

// The `users` table
const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Name is required' },
        len: {
          args: [2, 100],
          msg: 'Name must be between 2 and 100 characters',
        },
      },
    },
    email: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: { msg: 'Email is required' },
        isEmail: { msg: 'Valid email address is required' },
      },
    },
    // VIRTUAL: not a column. We set `password`; the hook saves `password_hash`.
    password: {
      type: DataTypes.VIRTUAL,
    },
    password_hash: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
      },
    },
    // student, club_rep or admin
    role: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: 'student',
      validate: {
        isIn: {
          args: [['student', 'club_rep', 'admin']],
          msg: 'Role must be student, club_rep, or admin',
        },
      },
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'users',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false,
    hooks: {
      // Runs before every save of a user: turns `password` into a bcrypt hash.
      // So a plain password can never reach the database.
      async beforeValidate(user) {
        if (user.password) {
          user.password_hash = await bcrypt.hash(user.password, SALT_ROUNDS);
          user.password = undefined; // forget the plain password right away
        }
      },
    },
  }
);

export default User;
