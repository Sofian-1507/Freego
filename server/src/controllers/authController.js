const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const generateToken = require('../utils/generateToken');
const { isSignupOpen } = require('../middleware/signupGate');
const { sendMail } = require('../utils/mailer');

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

const RESET_MINUTES = 60;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// The answer is the same whether or not the email has an account, so this cannot be used to
// find out who is registered. The email itself is sent in the background for the same reason:
// waiting for the mail server would make an existing account answer more slowly.
const forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email });

  if (user) {
    const token = crypto.randomBytes(32).toString('hex'); // only the emailed link has this
    await User.updateOne(
      { _id: user._id },
      { passwordResetToken: hashToken(token), passwordResetExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000) }
    );

    const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${token}`;
    sendMail({
      to: user.email,
      subject: 'Reset your DecisionLog password',
      text: `Hi ${user.name},\n\nUse this link to choose a new password. It works once and expires in ${RESET_MINUTES} minutes:\n\n${link}\n\nIf you did not ask for this, ignore this email. Your password stays the same.`,
      html: `<p>Hi ${escapeHtml(user.name)},</p><p>Use this link to choose a new password. It works once and expires in ${RESET_MINUTES} minutes:</p><p><a href="${link}">Choose a new password</a></p><p>If you did not ask for this, ignore this email. Your password stays the same.</p>`,
    }).catch((error) => console.error(`Password reset email failed: ${error.message}`));
  }

  res.json({ success: true, message: 'If that email has an account, a reset link is on its way.' });
};

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const resetPassword = async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: hashToken(req.body.token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');
  if (!user) {
    throw new ApiError(400, 'This reset link is invalid or has expired. Ask for a new one.');
  }

  user.password = req.body.password; // hashed by the schema before it is saved
  user.passwordChangedAt = new Date(); // logs out every earlier login
  user.passwordResetToken = undefined; // the link works once
  user.passwordResetExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Password updated. You can log in with it now.' });
};

module.exports = { register, login, getMe, getConfig, forgotPassword, resetPassword };
