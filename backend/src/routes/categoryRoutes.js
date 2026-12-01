const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const categoryValidator = require('../validators/categoryValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// All logged in users can list categories (CAJERO, ENCARGADO, ADMIN)
router.get('/', categoryController.getAll);
router.get('/:id', categoryController.getById);

// Admin and Encargado can manage categories
router.post(
  '/',
  requireRole('ADMIN', 'ENCARGADO'),
  categoryValidator.create,
  validateRequest,
  categoryController.create
);

router.put(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  categoryValidator.update,
  validateRequest,
  categoryController.update
);

router.patch(
  '/:id/toggle',
  requireRole('ADMIN', 'ENCARGADO'),
  categoryController.toggleActive
);

module.exports = router;
