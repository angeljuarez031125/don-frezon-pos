const { body } = require('express-validator');

const customerValidator = {
  create: [
    body('nombre')
      .trim()
      .notEmpty()
      .withMessage('El nombre es obligatorio')
      .isLength({ max: 150 })
      .withMessage('El nombre no debe exceder 150 caracteres'),
    body('telefono')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 20 }),
    body('email')
      .optional({ nullable: true, checkFalsy: true })
      .isEmail()
      .withMessage('Formato de correo inválido')
      .isLength({ max: 150 }),
    body('notas')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
  ],
  update: [
    body('nombre')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('El nombre no puede estar vacío')
      .isLength({ max: 150 }),
    body('telefono')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 20 }),
    body('email')
      .optional({ nullable: true, checkFalsy: true })
      .isEmail()
      .withMessage('Formato de correo inválido'),
    body('notas')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
    body('activo')
      .optional()
      .isBoolean()
      .withMessage('El campo activo debe ser booleano'),
  ]
};

module.exports = customerValidator;
