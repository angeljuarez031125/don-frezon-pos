const express = require('express');
const router = express.Router();
const saleController = require('../controllers/saleController');
const saleValidator = require('../validators/saleValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// All roles can list and view sales
router.get('/', saleController.getAll);
router.get('/:id', saleController.getById);

// All roles can create a sale
router.post(
  '/',
  saleValidator.create,
  validateRequest,
  saleController.create
);

// Only ADMIN and ENCARGADO can cancel a sale
router.post(
  '/:id/cancel',
  requireRole('ADMIN', 'ENCARGADO'),
  saleValidator.cancel,
  validateRequest,
  saleController.cancel
);

module.exports = router;
