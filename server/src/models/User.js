import bcrypt from 'bcrypt';
import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// bcrypt cost: 2^10 rounds. Higher is slower for attackers (and for our server).
const SALT_ROUNDS = 10;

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
    // VIRTUAL = exists on the model object but has no column in the table.
    // Code sets `password`; the hook below turns it into `password_hash`.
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
      /**
       * Sequelize hook: runs automatically before every create/save of a User.
       * If a plain `password` was given, store only its bcrypt hash, so no code
       * path (register, seed, future admin tools) can save a plain-text password.
       *
       * beforeValidate (not beforeCreate) because Sequelize validates before
       * beforeCreate runs, and password_hash must already be filled in by then.
       */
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
