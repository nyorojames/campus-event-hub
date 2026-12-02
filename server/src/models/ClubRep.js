import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

const ClubRep = sequelize.define(
  'ClubRep',
  {
    user_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
    },
    club_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false,
      references: { model: 'clubs', key: 'id' },
      onDelete: 'CASCADE',
    },
  },
  {
    tableName: 'club_reps',
    timestamps: false,
    indexes: [{ name: 'idx_club_reps_club', fields: ['club_id'] }],
  }
);

export default ClubRep;
