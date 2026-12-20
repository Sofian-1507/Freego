const { body } = require('express-validator');

// Each chain checks one field of req.body. The results are read later by validate.js.
// isString comes first and bail() stops the chain, so objects such as { "$ne": null }
// are rejected before they can reach a database query.

const registerRules = [
  body('name')
    .isString().withMessage('Name is required').bail()
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name must be at most 100 characters'),

  body('email')
    .isString().withMessage('Email is required').bail()
    .trim()
    .isLength({ max: 254 }).withMessage('Email is too long').bail()
    .isEmail().withMessage('Email is not valid'),

  body('password')
    .isString().withMessage('Password is required').bail()
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    // bcrypt ignores everything after 72 bytes (an emoji is 4 bytes, so count bytes)
    .custom((value) => Buffer.byteLength(value) <= 72).withMessage('Password is too long'),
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

module.exports = { registerRules, loginRules };
