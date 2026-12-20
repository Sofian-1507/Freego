const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { registerRules, loginRules } = require('../middleware/authValidators');
const validate = require('../middleware/validate');

const router = express.Router();

// Middleware runs left to right: check the input, stop if it is bad, then the controller
router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.get('/me', protect, getMe);

module.exports = router;
