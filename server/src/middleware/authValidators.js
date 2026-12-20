const { body } = require('express-validator');

// Each chain checks one field of req.body. The results are read later by validate.js.
// isString comes first and bail() stops the chain, so objects such as { "$ne": null }
// are rejected before they can reach a database query.

// One rule for every place a new password is chosen: sign-up and password reset
const passwordRule = () =>
  body('password')
    .isString().withMessage('Password is required').bail()
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    // bcrypt ignores everything after 72 bytes (an emoji is 4 bytes, so count bytes)
    .custom((value) => Buffer.byteLength(value) <= 72).withMessage('Password is too long');

const emailRule = () =>
  body('email')
    .isString().withMessage('Email is required').bail()
    .trim()
    .isLength({ max: 254 }).withMessage('Email is too long').bail()
    .isEmail().withMessage('Email is not valid');

const registerRules = [
  body('name')
    .isString().withMessage('Name is required').bail()
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name must be at most 100 characters'),

  emailRule(),

  passwordRule(),
];

// Login only checks that both values exist. Password rules belong to registration.
const loginRules = [
  body('email')
    .isString().withMessage('Email is required').bail()
    .trim()
    .notEmpty().withMessage('Email is required'),

  body('password')
    .isString().withMessage('Password is required').bail()
    .notEmpty().withMessage('Password is required'),
];

const forgotRules = [emailRule()];

// The token is 32 random bytes as hex. Anything else cannot be a real token, so it is
// refused before it reaches the database.
const resetRules = [
  body('token')
    .isString().withMessage('Reset token is required').bail()
    .matches(/^[a-f0-9]{64}$/).withMessage('This reset link is not valid'),
  passwordRule(),
];

module.exports = { registerRules, loginRules, forgotRules, resetRules };
