const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');
const { isSignupOpen } = require('../middleware/signupGate');

// Express 5 sends errors thrown in async functions to errorHandler, so no try/catch here.
// The input was already checked by the rules in authValidators.js.

const register = async (req, res) => {
  // Only these fields are read, so a client cannot choose their own role
  const { name, email, password } = req.body;

  // The schema lowercases the email in this query too
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({ success: true, token: generateToken(user._id), user });
};

const login = async (req, res) => {
  const { email, password } = req.body;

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

// Public: lets the client hide the register form when sign-up is closed
const getConfig = (req, res) => {
  res.json({ success: true, data: { signupOpen: isSignupOpen() } });
};

module.exports = { register, login, getMe, getConfig };
