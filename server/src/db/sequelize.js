// Load server/.env so DATABASE_URL is set
import 'dotenv/config';
import { Sequelize } from 'sequelize';

// One connection to PostgreSQL, used by every model.
// underscored: true → columns are named like created_at, club_id
const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  define: {
    underscored: true,
  },
});

export default sequelize;
