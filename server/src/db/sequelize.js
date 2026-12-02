// Load server/.env so DATABASE_URL is available regardless of entry point
import 'dotenv/config';
import { Sequelize } from 'sequelize';

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: 'postgres',
  logging: false,
  define: {
    underscored: true,
  },
});

export default sequelize;
