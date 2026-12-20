const ApiError = require('../utils/ApiError');

// Sign-up is off unless ALLOW_SIGNUP=true. It is read on every request, so tests can switch it.
const isSignupOpen = () => process.env.ALLOW_SIGNUP === 'true';

// Put this before the register rules, so a closed sign-up is refused whatever the body says
const requireSignupOpen = (req, res, next) => {
  if (!isSignupOpen()) {
    throw new ApiError(403, 'Sign-up is closed. Ask an admin for an account.');
  }
  next();
};

module.exports = { isSignupOpen, requireSignupOpen };
