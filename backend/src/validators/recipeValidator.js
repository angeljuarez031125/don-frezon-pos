const { body, param } = require('express-validator');

const recipeValidator = {
  save: [
    param('productId')
      .isInt({ min: 1 })
      .withMessage('ID de producto no válido'),
    body('nombre')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 100 }),
    body('instrucciones')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 1000 }),
    body('ingredientes')
      .isArray({ min: 1 })
      .withMessage('La receta debe incluir al menos 1 ingrediente'),
    body('ingredientes.*.insumo_id')
      .isInt({ min: 1 })
      .withMessage('ID de insumo no válido'),
    body('ingredientes.*.cantidad')
      .isFloat({ gt: 0 })
      .withMessage('La cantidad del ingrediente debe ser mayor a 0'),
    body('ingredientes.*.unidad_medida')
      .trim()
      .notEmpty()
      .withMessage('La unidad de medida del ingrediente es requerida'),
  ]
};

module.exports = recipeValidator;
