const { body } = require('express-validator');

const categoryValidator = {
  create: [
    body('nombre')
      .trim()
      .notEmpty()
      .withMessage('El nombre de la categoría es requerido')
      .isLength({ max: 100 })
      .withMessage('El nombre no debe exceder 100 caracteres'),
    body('descripcion')
      .optional({ checkFalsy: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('La descripción no debe exceder 255 caracteres'),
    body('color')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('El color debe ser un código hex válido (#RRGGBB)'),
    body('icono')
      .optional()
      .trim()
      .isLength({ max: 50 })
      .withMessage('El nombre del icono no debe exceder 50 caracteres'),
    body('orden')
      .optional()
      .isInt({ min: 0 })
      .withMessage('El orden debe ser un número entero mayor o igual a 0'),
  ],

  update: [
    body('nombre')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('El nombre de la categoría no puede estar vacío')
      .isLength({ max: 100 })
      .withMessage('El nombre no debe exceder 100 caracteres'),
    body('descripcion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('La descripción no debe exceder 255 caracteres'),
    body('color')
      .optional()
      .matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
      .withMessage('El color debe ser un código hex válido (#RRGGBB)'),
    body('icono')
      .optional()
      .trim()
      .isLength({ max: 50 }),
    body('orden')
      .optional()
      .isInt({ min: 0 }),
    body('activo')
      .optional()
      .isBoolean()
      .withMessage('Activo debe ser un valor booleano'),
  ]
};

module.exports = categoryValidator;
