const express = require('express');
const router = express.Router();
const supplyController = require('../controllers/supplyController');
const supplyValidator = require('../validators/supplyValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// All logged in users can view supplies
router.get('/', supplyController.getAll);
router.get('/:id', supplyController.getById);

// Admin and Encargado can manage supplies
router.post(
  '/',
  requireRole('ADMIN', 'ENCARGADO'),
  supplyValidator.create,
  validateRequest,
  supplyController.create
);

router.put(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  supplyValidator.update,
  validateRequest,
  supplyController.update
);

router.patch(
  '/:id/toggle',
  requireRole('ADMIN', 'ENCARGADO'),
  supplyController.toggleActive
);

module.exports = router;
