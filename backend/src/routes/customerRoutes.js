const express = require('express');
const router = express.Router();
const customerController = require('../controllers/customerController');
const customerValidator = require('../validators/customerValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

router.get('/', customerController.getAll);
router.get('/:id', customerController.getById);

router.post(
  '/',
  customerValidator.create,
  validateRequest,
  customerController.create
);

router.put(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  customerValidator.update,
  validateRequest,
  customerController.update
);

router.delete(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  customerController.delete
);

module.exports = router;
