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
import healthRoutes from './routes/healthRoutes.js';
import csrfRoutes from './routes/csrfRoutes.js';
import authRoutes from './routes/authRoutes.js';
import accessRoutes from './routes/accessRoutes.js';
import structureRoutes from './routes/structureRoutes.js';
import clubRoutes from './routes/clubRoutes.js';
import postRoutes from './routes/postRoutes.js';
import albumRoutes from './routes/albumRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import sitemapRoutes from './routes/sitemapRoutes.js';
import savedEventRoutes from './routes/savedEventRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { touchSessionActivity } from './middleware/visitMiddleware.js';
import { UPLOADS_DIR } from './middleware/uploadMiddleware.js';
import { me } from './controllers/authController.js';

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
app.use(sitemapRoutes);
app.use('/api', healthRoutes);
app.use('/api', csrfRoutes);
app.use('/api', statsRoutes);

// Protect all state-changing /api requests with signed double-submit CSRF checks
app.use('/api', doubleCsrfProtection);

// API routes
app.use('/api/auth', authRoutes);
app.get('/api/me', me);
app.use('/api', accessRoutes);
app.use('/api', structureRoutes);
app.use('/api', clubRoutes);
app.use('/api', postRoutes);
app.use('/api', albumRoutes);
app.use('/api', savedEventRoutes);
app.use('/api', userRoutes);

// Return JSON 403 for rejected CSRF tokens instead of an HTML error page
app.use(csrfErrorHandler);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
