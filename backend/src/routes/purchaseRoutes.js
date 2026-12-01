const express = require('express');
const router = express.Router();
const purchaseController = require('../controllers/purchaseController');
const purchaseValidator = require('../validators/purchaseValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// View purchase history
router.get('/', purchaseController.getAll);
router.get('/:id', purchaseController.getById);

// Register purchase (Admin & Encargado)
router.post(
  '/',
  requireRole('ADMIN', 'ENCARGADO'),
  purchaseValidator.create,
  validateRequest,
  purchaseController.create
);

module.exports = router;
