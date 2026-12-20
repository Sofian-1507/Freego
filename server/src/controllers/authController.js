const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');

// Express 5 sends errors thrown in async functions to errorHandler, so no try/catch here.

// Rejects missing values and objects such as { "$ne": null }, which could change a query
const requireStrings = (...values) => {
  if (values.some((value) => typeof value !== 'string' || value === '')) {
    throw new ApiError(400, 'Please provide all required fields as text');
  }
};

const register = async (req, res) => {
  // Only these fields are read, so a client cannot choose their own role
  const { name, email, password } = req.body || {};
  requireStrings(name, email, password);

  // The schema lowercases and trims the email in this query too
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({ success: true, token: generateToken(user._id), user });
};

const login = async (req, res) => {
  const { email, password } = req.body || {};
  requireStrings(email, password);

  const user = await User.findOne({ email }).select('+password');

  // Same message for both cases, so login doesn't say which part was wrong
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({ success: true, token: generateToken(user._id), user });
};

// protect has already loaded the user
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

module.exports = { register, login, getMe };
