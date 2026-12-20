const express = require('express');
const { register, login, getMe, getConfig } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { registerRules, loginRules } = require('../middleware/authValidators');
const validate = require('../middleware/validate');
const { requireSignupOpen } = require('../middleware/signupGate');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');

const router = express.Router();

// Middleware runs left to right: check the input, stop if it is bad, then the controller
// What the login and register pages need to know before anyone is signed in
router.get('/config', getConfig);
// The sign-up check comes first, so a closed sign-up costs nothing and leaks nothing
router.post('/register', requireSignupOpen, registerLimiter, registerRules, validate, register);
router.post('/login', loginLimiter, loginRules, validate, login);
router.get('/me', protect, getMe);

module.exports = router;
