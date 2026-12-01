const { body } = require('express-validator');

const supplierValidator = {
  create: [
    body('nombre')
      .trim()
      .notEmpty()
      .withMessage('El nombre del proveedor es requerido')
      .isLength({ max: 100 }),
    body('contacto')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 100 }),
    body('telefono')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 20 }),
    body('email')
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isEmail()
      .withMessage('Email no válido'),
    body('direccion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 }),
  ],

  update: [
    body('nombre')
      .optional()
      .trim()
      .notEmpty()
      .isLength({ max: 100 }),
    body('contacto')
      .optional({ nullable: true })
      .trim(),
    body('telefono')
      .optional({ nullable: true })
      .trim(),
    body('email')
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isEmail(),
    body('direccion')
      .optional({ nullable: true })
      .trim(),
    body('activo')
      .optional()
      .isBoolean(),
  ]
};

module.exports = supplierValidator;
