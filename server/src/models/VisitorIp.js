import { DataTypes } from 'sequelize';
import sequelize from '../db/sequelize.js';

// The `visitor_ips` table: when each IP was last counted (so refreshing does not count)
const VisitorIp = sequelize.define(
  'VisitorIp',
  {
    // A hash of the IP, so the real IP is never stored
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
