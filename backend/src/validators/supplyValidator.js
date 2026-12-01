const { body } = require('express-validator');

const VALID_UNITS = ['pieza', 'kilogramo', 'gramo', 'litro', 'mililitro', 'bolsa', 'caja', 'paquete', 'unidad'];

const supplyValidator = {
  create: [
    body('nombre')
      .trim()
      .notEmpty()
      .withMessage('El nombre del insumo es requerido')
      .isLength({ max: 100 })
      .withMessage('El nombre no debe exceder 100 caracteres'),
    body('codigo')
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isLength({ max: 50 })
      .withMessage('El código no debe exceder 50 caracteres'),
    body('descripcion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 }),
    body('unidad_medida')
      .trim()
      .notEmpty()
      .withMessage('La unidad de medida es requerida')
      .isIn(VALID_UNITS)
      .withMessage(`Unidad no válida. Debe ser una de: ${VALID_UNITS.join(', ')}`),
    body('stock_actual')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El stock inicial debe ser un número mayor o igual a 0'),
    body('stock_minimo')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El stock mínimo debe ser un número mayor o igual a 0'),
    body('costo_promedio')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El costo promedio debe ser un número mayor o igual a 0'),
  ],

  update: [
    body('nombre')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('El nombre del insumo no puede estar vacío')
      .isLength({ max: 100 }),
    body('codigo')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 50 }),
    body('descripcion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 }),
    body('unidad_medida')
      .optional()
      .trim()
      .isIn(VALID_UNITS)
      .withMessage(`Unidad no válida. Debe ser una de: ${VALID_UNITS.join(', ')}`),
    body('stock_minimo')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El stock mínimo debe ser mayor o igual a 0'),
    body('costo_promedio')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El costo promedio debe ser mayor o igual a 0'),
    body('activo')
      .optional()
      .isBoolean(),
  ]
};

module.exports = supplyValidator;
