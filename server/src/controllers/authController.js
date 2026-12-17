import bcrypt from 'bcrypt';
import {
  createUser,
  findUserByEmail,
  findUserById,
} from '../services/userService.js';
import { clearCsrfCookie } from '../middleware/csrfMiddleware.js';
import {
  isUniqueViolation,
  isValidationError,
  getValidationErrorMessage,
} from '../utils/dbErrors.js';

const REMEMBER_ME_MAX_AGE = 1000 * 60 * 60 * 24 * 30; // 30 days in ms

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

export async function register(req, res) {
  const { name, email, password } = req.body;

  try {
    // The User model's beforeValidate hook hashes the password before it is saved
    const user = await createUser({ name, email, password });

    // Issue a fresh session ID and save userId into the Postgres `session` table
    await regenerateSession(req); // throw away the old session ID, get a brand-new one
    req.session.userId = user.id; // logs the new user in
    await saveSession(req); // write the session row to PostgreSQL now
    clearCsrfCookie(res); // old CSRF token belonged to "anonymous" → delete it

    return res.status(201).json({ user });
  } catch (err) {
    if (isValidationError(err)) {
      return res.status(400).json({ error: getValidationErrorMessage(err) });
    }
    // users.email is UNIQUE, so a second account with the same email is refused
    if (isUniqueViolation(err)) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    console.error('Register failed:', err.message);
    return res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req, res) {
  const { email, password, rememberMe } = req.body;

  try {
    const row = await findUserByEmail(email);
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
    if (rememberMe) {
      // Persistent HttpOnly cookie: survives closing and reopening the browser
      req.session.cookie.maxAge = REMEMBER_ME_MAX_AGE;
    } else {
      // Session-only cookie: survives page refreshes, clears when browser closes
      req.session.cookie.expires = false;
    }
    await saveSession(req);
    clearCsrfCookie(res);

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
}

export async function logout(req, res) {
  try {
    await destroySession(req);
    res.clearCookie('connect.sid', cookieClearOptions);
    clearCsrfCookie(res);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Logout failed:', err.message);
    return res.status(500).json({ error: 'Logout failed' });
  }
}

export async function me(req, res) {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  try {
    // Fetch fresh user info so role changes made by an admin take effect right away
    const user = await findUserById(req.session.userId);

    if (!user) {
      // User no longer exists in DB — clear the stale session
      await destroySession(req);
      res.clearCookie('connect.sid', cookieClearOptions);
      clearCsrfCookie(res);
      return res.json({ user: null });
    }

    return res.json({ user });
  } catch (err) {
    console.error('/api/me failed:', err.message);
    return res.status(500).json({ error: 'Failed to load current user' });
  }
}
