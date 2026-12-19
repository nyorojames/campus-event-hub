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

// express-session uses callbacks; these wrap them so we can use await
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

// POST /api/auth/register — create an account and log in
export async function register(req, res) {
  const { name, email, password } = req.body;

  try {
    // The User model's beforeValidate hook hashes the password before it is saved
    const user = await createUser({ name, email, password });

    // Log the new user in: new session ID, store userId in the session table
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

// POST /api/auth/login — check email and password, then log in
export async function login(req, res) {
  const { email, password, rememberMe } = req.body;

  try {
    const row = await findUserByEmail(email);
    const passwordMatches = row
      ? await bcrypt.compare(password, row.password_hash)
      : false;

    // Same message for wrong email and wrong password, so nobody can test which emails exist
    if (!row || !passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // New session ID on login, so an ID someone planted before login is useless
    await regenerateSession(req);
    req.session.userId = row.id;
    if (rememberMe) {
      // "Remember me": cookie stays after the browser is closed
      req.session.cookie.maxAge = REMEMBER_ME_MAX_AGE;
    } else {
      // Otherwise: cookie is deleted when the browser closes
      req.session.cookie.expires = false;
    }
    await saveSession(req);
    clearCsrfCookie(res);

    // Never send password_hash to the browser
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

// POST /api/auth/logout — delete the session and the cookies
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

// GET /api/me — who is logged in? (App.jsx asks this when the site opens)
export async function me(req, res) {
  if (!req.session.userId) {
    return res.json({ user: null });
  }

  try {
    // Read the user again, so a role change by the admin shows up right away
    const user = await findUserById(req.session.userId);

    if (!user) {
      // The user was deleted: log them out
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
