const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const supplierValidator = require('../validators/supplierValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// All logged in users can view suppliers
router.get('/', supplierController.getAll);
router.get('/:id', supplierController.getById);

// Admin & Encargado can manage suppliers
router.post(
  '/',
  requireRole('ADMIN', 'ENCARGADO'),
  supplierValidator.create,
  validateRequest,
  supplierController.create
);

router.put(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  supplierValidator.update,
  validateRequest,
  supplierController.update
);

router.patch(
  '/:id/toggle',
  requireRole('ADMIN', 'ENCARGADO'),
  supplierController.toggleActive
);

module.exports = router;
