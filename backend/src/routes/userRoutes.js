const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { createUserRules, updateUserRules, changePasswordRules } = require('../validators/userValidator');
const { validate } = require('../middleware/validateRequest');
const { authenticateToken, requireRole } = require('../middleware/auth');

// All user routes require authentication
router.use(authenticateToken);

// GET /api/users/roles — get available roles (needed by user creation form)
router.get('/roles', userController.getRoles);

// GET /api/users — list all users (ADMIN only)
router.get('/', requireRole('ADMIN'), userController.getAll);

// GET /api/users/:id — get user by ID (ADMIN only)
router.get('/:id', requireRole('ADMIN'), userController.getById);

// POST /api/users — create user (ADMIN only)
router.post('/', requireRole('ADMIN'), createUserRules, validate, userController.create);

// PUT /api/users/:id — update user (ADMIN only)
router.put('/:id', requireRole('ADMIN'), updateUserRules, validate, userController.update);

// PATCH /api/users/:id/toggle-active — toggle user active status (ADMIN only)
router.patch('/:id/toggle-active', requireRole('ADMIN'), userController.toggleActive);

// PATCH /api/users/:id/password — change user password (ADMIN only)
router.patch('/:id/password', requireRole('ADMIN'), changePasswordRules, validate, userController.changePassword);

module.exports = router;
