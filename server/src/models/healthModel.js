import { QueryTypes } from 'sequelize';
import { sequelize } from '../db/models/index.js';

// Model layer: checks live PostgreSQL connectivity via Sequelize without knowing about HTTP req/res
export async function getDatabaseTime() {
  const rows = await sequelize.query('SELECT NOW() AS now', {
    type: QueryTypes.SELECT,
  });
  return rows[0].now;
}
