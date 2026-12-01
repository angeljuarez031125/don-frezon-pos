const express = require('express');
const router = express.Router();
const cashRegisterController = require('../controllers/cashRegisterController');
const cashRegisterValidator = require('../validators/cashRegisterValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// Get currently active session for logged-in user
router.get('/active', cashRegisterController.getActive);

// History of all cash sessions (Admin and Encargado)
router.get(
  '/history',
  requireRole('ADMIN', 'ENCARGADO'),
  cashRegisterController.getHistory
);

// Get session details and financial summary
router.get('/:id', cashRegisterController.getById);
router.get('/:id/summary', cashRegisterController.getSummary);

// Open new session
router.post(
  '/open',
  cashRegisterValidator.open,
  validateRequest,
  cashRegisterController.open
);

// Add movement (RETIRO / DEPOSITO)
router.post(
  '/:id/movements',
  cashRegisterValidator.movement,
  validateRequest,
  cashRegisterController.addMovement
);

// Close session (Corte de caja)
router.post(
  '/:id/close',
  cashRegisterValidator.close,
  validateRequest,
  cashRegisterController.close
);

module.exports = router;
