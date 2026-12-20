const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

// Put this before any route that needs a logged-in user
const protect = async (req, res, next) => {
  // Expected header: "Authorization: Bearer <token>"
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'Not authorised, no token');
  }

  // Checks signature and expiry. It throws if either fails, and errorHandler returns 401.
  const payload = jwt.verify(token, process.env.JWT_SECRET);

  // The account may have been deleted after the token was issued
  const user = await User.findById(payload.id);
  if (!user) {
    throw new ApiError(401, 'Not authorised, user no longer exists');
  }

  // A password change (a reset) logs out every earlier login. iat is in whole seconds.
  if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new ApiError(401, 'Not authorised, the password was changed. Log in again.');
  }

  req.user = user;
  next();
};

// Returns a middleware for the given roles, e.g. authorize('admin').
// Use it after protect, which sets req.user.
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, 'You do not have permission to do this');
  }
  next();
};

module.exports = { protect, authorize };
