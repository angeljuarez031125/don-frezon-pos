const express = require('express');
const router = express.Router();
const recipeController = require('../controllers/recipeController');
const recipeValidator = require('../validators/recipeValidator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');

router.use(authenticateToken);

// All logged in users can view recipes
router.get('/', recipeController.getAll);
router.get('/:id', recipeController.getById);
router.get('/producto/:productId', recipeController.getByProductId);

// Admin and Encargado can manage recipes
router.post(
  '/producto/:productId',
  requireRole('ADMIN', 'ENCARGADO'),
  recipeValidator.save,
  validateRequest,
  recipeController.save
);

router.delete(
  '/:id',
  requireRole('ADMIN', 'ENCARGADO'),
  recipeController.delete
);

module.exports = router;
