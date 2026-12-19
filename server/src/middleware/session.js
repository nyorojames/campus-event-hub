import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';

if (!process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing from server/.env');
}

// The login cookie (connect.sid) only holds a session ID; the data (userId) is in PostgreSQL
const PgSession = connectPgSimple(session);

// Store sessions in PostgreSQL (`session` table) instead of server RAM
const sessionMiddleware = session({
  store: new PgSession({
    conString: process.env.DATABASE_URL, // same database as Sequelize
    tableName: 'session',
    // Create the `session` table the first time the server starts
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET,
  // Only write to the database when the session changed
  resave: false,
  // No session (and no cookie) until someone logs in
  saveUninitialized: false,
  cookie: {
    // JavaScript in the page cannot read the cookie
    httpOnly: true,
    // Other websites cannot send this cookie with their requests
    sameSite: 'lax',
    // HTTPS only once the site is deployed (http://localhost is fine now)
    secure: process.env.NODE_ENV === 'production',
    // Logged in for 7 days (in milliseconds)
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
});

export default sessionMiddleware;
