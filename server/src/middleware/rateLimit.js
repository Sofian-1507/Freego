const { rateLimit } = require('express-rate-limit');

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// The limits are read on every request, so they can be changed in .env without code
// and tests can lower them. Counts are kept in memory, per address, and reset on restart.
const fromEnv = (name, fallback) => () => Number(process.env[name]) || fallback;

const tooMany = (what) => ({
  success: false,
  message: `Too many ${what}. Try again in 15 minutes.`,
  errors: [],
});

const common = {
  windowMs: WINDOW_MS,
  standardHeaders: 'draft-7', // sends RateLimit headers so a client can see how many are left
  legacyHeaders: false,
};

// Wrong passwords only: a correct login doesn't count, so normal use is never blocked.
const loginLimiter = rateLimit({
  ...common,
  limit: fromEnv('AUTH_RATE_LIMIT_MAX', 10),
  skipSuccessfulRequests: true,
  message: tooMany('failed login attempts'),
});

// Every sign-up attempt counts, successful or not
const registerLimiter = rateLimit({
  ...common,
  limit: fromEnv('AUTH_RATE_LIMIT_MAX', 10),
  message: tooMany('sign-up attempts'),
});

// Asking for a reset email, or trying a reset link. Every attempt counts, so this cannot be
// used to flood someone's inbox or to guess links.
const passwordResetLimiter = rateLimit({
  ...common,
  limit: fromEnv('AUTH_RATE_LIMIT_MAX', 10),
  message: tooMany('password reset attempts'),
});

// A gentler limit for everything else. It is high enough for normal use of the app.
const apiLimiter = rateLimit({
  ...common,
  limit: fromEnv('API_RATE_LIMIT_MAX', 1000),
  message: tooMany('requests'),
});

module.exports = { loginLimiter, registerLimiter, passwordResetLimiter, apiLimiter };
