const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const productValidator = require('../validators/productValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// All logged in users can list products
router.get('/', productController.getAll);
router.get('/:id', productController.getById);

// Admin and Encargado can manage products
router.post(
  '/',
  requireRole('ADMIN', 'ENCARGADO'),
  productValidator.create,
  validateRequest,
  productController.create
);

router.put(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  productValidator.update,
  validateRequest,
  productController.update
);

router.patch(
  '/:id/toggle',
  requireRole('ADMIN', 'ENCARGADO'),
  productController.toggleActive
);

module.exports = router;
