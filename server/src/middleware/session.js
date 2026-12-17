import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing from server/.env');
}

const PgSession = connectPgSimple(session);

// Store sessions in PostgreSQL (`session` table) instead of server RAM
const sessionMiddleware = session({
  store: new PgSession({
    conString: process.env.DATABASE_URL, // same database as Sequelize
    tableName: 'session',
    // Automatically create the `session` table and expire index on first startup
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET,
  // Only save back to Postgres when session data actually changes
  resave: false,
  // Do not create empty sessions or cookies for logged-out visitors
  saveUninitialized: false,
  cookie: {
    // Hide the cookie from browser JavaScript (protects against XSS theft)
    httpOnly: true,
    // Send cookie on same-site requests and top-level navigations
    sameSite: 'lax',
    // Require HTTPS in production while allowing http://localhost in development
    secure: process.env.NODE_ENV === 'production',
    // Keep login sessions for 7 days (milliseconds)
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
});

export default sessionMiddleware;
