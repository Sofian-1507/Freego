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

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET); // checks signature and expiry
  } catch {
    throw new ApiError(401, 'Not authorised, invalid or expired token');
  }

  // The account may have been deleted after the token was issued
  const user = await User.findById(payload.id);
  if (!user) {
    throw new ApiError(401, 'Not authorised, user no longer exists');
  }

  req.user = user;
  next();
};

module.exports = protect;
