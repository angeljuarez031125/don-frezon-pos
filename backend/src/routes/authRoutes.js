const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginRules } = require('../validators/authValidator');
const { validate } = require('../middleware/validateRequest');
const { authenticateToken } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');

// POST /api/auth/login
router.post('/login', loginLimiter, loginRules, validate, authController.login);

// POST /api/auth/refresh
router.post('/refresh', authController.refresh);

// POST /api/auth/logout (requires auth)
router.post('/logout', authenticateToken, authController.logout);

// GET /api/auth/profile (requires auth)
router.get('/profile', authenticateToken, authController.getProfile);

module.exports = router;
