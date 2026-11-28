import { Router } from 'express';
import bcrypt from 'bcrypt';
import { body, validationResult } from 'express-validator';
import pool from '../db/pool.js';

const router = Router();
const SALT_ROUNDS = 10;

const cookieClearOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};

// Small Promise wrappers around express-session's callback-based methods
function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => (err ? reject(err) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => (err ? reject(err) : resolve()));
  });
}

// Validation rules for registration
const registerRules = [
  body('name')
    .isString()
    .withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isString()
    .withMessage('Please enter a valid email address')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .toLowerCase(),
  body('password')
    .isString()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 72 })
    .withMessage('Password must be between 8 and 72 characters'),
];

// Validation rules for login
const loginRules = [
  body('email')
    .isString()
    .withMessage('Please enter a valid email address')
    .trim()
    .isEmail()
    .withMessage('Please enter a valid email address')
    .toLowerCase(),
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required'),
];

// POST /api/auth/register
router.post('/auth/register', registerRules, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
  }

  const { name, email, password } = req.body;

  try {
    // Hash the password with a random per-user salt (never store plain text)
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Always force role = 'student' on the server (ignore any role sent by client)
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'student')
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );

    const user = result.rows[0];

    // Issue a fresh session ID and save userId into the Postgres `session` table
    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    return res.status(201).json({ user });
  } catch (err) {
    // PostgreSQL error code 23505 = unique_violation (email already registered)
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Register failed:', err.message);
    return res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/auth/login', loginRules, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg, errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    const result = await pool.query(
      'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
      [email]
    );

    const row = result.rows[0];
    const passwordMatches = row
      ? await bcrypt.compare(password, row.password_hash)
      : false;

    // Same generic error whether email or password was wrong (prevents account enumeration)
    if (!row || !passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Regenerate session ID on login to prevent session fixation attacks
    await regenerateSession(req);
    req.session.userId = row.id;
    await saveSession(req);

    // Return only safe fields — never include password_hash
    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
    };

    return res.json({ user });
  } catch (err) {
    console.error('Login failed:', err.message);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/logout
router.post('/auth/logout', async (req, res) => {
  try {
    await destroySession(req);
    // Clear the session cookie in the browser using the same cookie attributes
    res.clearCookie('connect.sid', cookieClearOptions);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Logout failed:', err.message);
    return res.status(500).json({ error: 'Logout failed' });
  }
});

// GET /api/me — tells React who is currently logged in (or null if logged out)
router.get('/me', async (req, res) => {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  try {
    // Fetch fresh user info so role changes made by an admin take effect right away
    const result = await pool.query(
      'SELECT id, name, email, role FROM users WHERE id = $1',
      [req.session.userId]
    );

    if (!result.rows[0]) {
      // User no longer exists in DB — clear the stale session
      await destroySession(req);
      res.clearCookie('connect.sid', cookieClearOptions);
      return res.json({ user: null });
    }

    return res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('/api/me failed:', err.message);
    return res.status(500).json({ error: 'Failed to load current user' });
  }
});

export default router;
