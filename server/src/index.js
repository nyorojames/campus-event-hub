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
import { UPLOADS_DIR } from './middleware/uploadMiddleware.js';
import { me } from './controllers/authController.js';
import { sequelize } from './models/index.js';
import { ensureCheckConstraints } from './db/constraints.js';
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

// In development every request arrives through the Vite proxy on this machine.
// Trusting a loopback proxy makes req.ip the visitor's address from X-Forwarded-For.
app.set('trust proxy', 'loopback');

// Core middleware (order matters: parse cookies & load session before CSRF)
app.use(helmet()); // Adds security headers to all responses
app.use(express.json({ limit: '100kb' })); // Parse JSON request bodies (limit to 100kb)
app.use(cookieParser()); // Turns the raw Cookie: header into req.cookies
app.use(sessionMiddleware); // Loads the session from the cookie and attaches it to req.session

// Serve uploaded club gallery images read-only with long browser cache (UUID filenames never mutate)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    maxAge: '30d',
    immutable: true,
  })
);

// Public read / sitemap / CSRF bootstrap endpoints
app.use(sitemapRoutes); // /sitemap.xml and /api/sitemap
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

// Return clean JSON 404 for unknown /api routes instead of Express's default HTML page
app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API endpoint not found' });
});

// Global JSON error fallback (catches malformed JSON bodies and unexpected errors)
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }
  console.error('Unhandled server error:', err?.message || err);
  return res.status(500).json({ error: 'Internal server error' });
});

async function startServer() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    await ensureCheckConstraints(sequelize);
    app.listen(port, () => {
      console.log(`Server running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server / sync database:', err);
    process.exit(1);
  }
}

startServer();
