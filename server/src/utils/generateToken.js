const jwt = require('jsonwebtoken');

// The token holds only the user id. It is signed, not encrypted: anyone can read it,
// but nobody can change it without JWT_SECRET.
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });

module.exports = generateToken;
