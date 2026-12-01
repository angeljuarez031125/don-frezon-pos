const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const inventoryValidator = require('../validators/inventoryValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// View movement logs
router.get('/movimientos', inventoryController.getMovements);

// Manual stock adjustment (Admin & Encargado)
router.post(
  '/ajuste',
  requireRole('ADMIN', 'ENCARGADO'),
  inventoryValidator.adjust,
  validateRequest,
  inventoryController.adjustStock
);

module.exports = router;
