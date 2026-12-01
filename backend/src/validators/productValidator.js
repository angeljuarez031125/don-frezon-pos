const { body } = require('express-validator');

const productValidator = {
  create: [
    body('categoria_id')
      .notEmpty()
      .withMessage('La categoría es requerida')
      .isInt({ min: 1 })
      .withMessage('ID de categoría no válido'),
    body('nombre')
      .trim()
      .notEmpty()
      .withMessage('El nombre del producto es requerido')
      .isLength({ max: 100 })
      .withMessage('El nombre no debe exceder 100 caracteres'),
    body('codigo')
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isLength({ max: 50 }),
    body('descripcion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
    body('precio_venta')
      .notEmpty()
      .withMessage('El precio de venta es requerido')
      .isFloat({ min: 0 })
      .withMessage('El precio de venta debe ser un número positivo'),
    body('imagen_url')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 }),
  ],

  update: [
    body('categoria_id')
      .optional()
      .isInt({ min: 1 })
      .withMessage('ID de categoría no válido'),
    body('nombre')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('El nombre del producto no puede estar vacío')
      .isLength({ max: 100 }),
    body('codigo')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 50 }),
    body('descripcion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
    body('precio_venta')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El precio de venta debe ser un número positivo'),
    body('imagen_url')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 }),
    body('activo')
      .optional()
      .isBoolean(),
  ]
};

module.exports = productValidator;
