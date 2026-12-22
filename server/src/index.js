// Read server/.env (database URL, secrets) into process.env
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
import sitemapRoutes from './routes/sitemapRoutes.js';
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

// Requests come through the Vite proxy; trust it so req.ip is the visitor's real IP
app.set('trust proxy', 'loopback');

// Middleware runs top to bottom for every request (cookies and session before CSRF)
app.use(helmet()); // Adds security headers
app.use(express.json({ limit: '100kb' })); // JSON body → req.body (max 100kb)
app.use(cookieParser()); // Cookie header → req.cookies
app.use(sessionMiddleware); // Session from the database → req.session

// Serve uploaded photos as files; browsers may cache them (a file never changes)
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    dotfiles: 'deny',
    index: false,
    maxAge: '30d',
    immutable: true,
  })
);

// Routes that need no CSRF token
app.use('/api/sitemap', sitemapRoutes); // data for the HTML page at /sitemap
app.use('/api/csrf-token', csrfRoutes);
app.use('/api/visits', visitRoutes);

// From here on, POST/PUT/PATCH/DELETE must send a valid CSRF token
app.use('/api', doubleCsrfProtection);

// One router per part of the API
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

// Bad CSRF token → 403 JSON
app.use(csrfErrorHandler);

// Unknown /api address → 404 JSON
app.use('/api', (req, res) => {
  return res.status(404).json({ error: 'API endpoint not found' });
});

// Last stop for any other error → 400 (broken JSON) or 500 JSON.
// Express 5 sends an error thrown in an async controller here by itself,
// so controllers only use try/catch when they answer a special error
// differently (e.g. a duplicate email → 409).
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }
  console.error('Unhandled server error:', err?.message || err);
  return res.status(500).json({ error: 'Internal server error' });
});

// Connect to the database, create missing tables, then start listening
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
