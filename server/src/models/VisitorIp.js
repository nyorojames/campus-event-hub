import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// One row per visitor IP: remembers when that IP was last counted, so refreshing
// the page cannot raise the visitor counter (see statsService.recordVisit).
const VisitorIp = sequelize.define(
  'VisitorIp',
  {
    // SHA-256 of the IP address: enough to recognise a returning visitor without storing the IP itself
    ip_hash: {
      type: DataTypes.TEXT,
      primaryKey: true,
      allowNull: false,
    },
    last_counted_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    tableName: 'visitor_ips',
    timestamps: false,
  }
);

export default VisitorIp;
