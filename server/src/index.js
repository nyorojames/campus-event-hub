// Load environment variables from server/.env before reading process.env
import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import sessionMiddleware from './middleware/session.js';
import {
  doubleCsrfProtection,
  csrfErrorHandler,
} from './middleware/csrfMiddleware.js';
import { touchSessionActivity } from './middleware/visitMiddleware.js';
import { UPLOADS_DIR } from './middleware/uploadMiddleware.js';
import { me } from './controllers/authController.js';
import { sequelize } from './db/models/index.js';
import sitemapRoutes from './routes/sitemapRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import csrfRoutes from './routes/csrfRoutes.js';
import visitRoutes from './routes/visitRoutes.js';
import authRoutes from './routes/authRoutes.js';
import campusRoutes from './routes/campusRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import clubRoutes from './routes/clubRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import announcementRoutes from './routes/announcementRoutes.js';
import postRoutes from './routes/postRoutes.js';
import albumRoutes from './routes/albumRoutes.js';
import photoRoutes from './routes/photoRoutes.js';
import savedEventRoutes from './routes/savedEventRoutes.js';
import repRoutes from './routes/repRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const app = express();
const port = process.env.PORT || 3000;

// Core middleware (order matters: parse cookies & load session before CSRF)
app.use(helmet());
app.use(express.json());
app.use(cookieParser());
app.use(sessionMiddleware);
app.use(touchSessionActivity);

// Serve uploaded club gallery images read-only (after helmet sets nosniff)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, { dotfiles: 'deny', index: false })
);

// Public read / sitemap / CSRF bootstrap endpoints
app.use('/sitemap.xml', sitemapRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/csrf-token', csrfRoutes);
app.use('/api/visits', visitRoutes);

// Protect all state-changing /api requests with signed double-submit CSRF checks
app.use('/api', doubleCsrfProtection);

// API routes mounted on dedicated resource prefixes
app.use('/api/auth', authRoutes);
app.get('/api/me', me);
app.use('/api/campuses', campusRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/albums', albumRoutes);
app.use('/api/photos', photoRoutes);
app.use('/api/saved-events', savedEventRoutes);
app.use('/api/rep', repRoutes);
app.use('/api/admin', adminRoutes);

// Return JSON 403 for rejected CSRF tokens instead of an HTML error page
app.use(csrfErrorHandler);

async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server / sync database:', err);
    process.exit(1);
  }
}

startServer();
