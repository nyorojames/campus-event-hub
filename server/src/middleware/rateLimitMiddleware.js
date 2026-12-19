import rateLimit from 'express-rate-limit';

// Protect login from brute-force password guessing while staying comfortable for demos
export const loginLimiter = rateLimit({
  // At most 20 tries per IP every 15 minutes
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many login attempts. Please try again in a few minutes.',
  },
});

// Protect registration from automated signup spam
export const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many registration attempts. Please try again later.',
  },
});
