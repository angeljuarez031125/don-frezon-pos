const { body } = require('express-validator');

const createUserRules = [
  body('nombre')
    .trim()
    .notEmpty().withMessage('El nombre es requerido')
    .isLength({ min: 2, max: 100 }).withMessage('El nombre debe tener entre 2 y 100 caracteres'),

  body('email')
    .trim()
    .notEmpty().withMessage('El correo electrónico es requerido')
    .isEmail().withMessage('Formato de correo electrónico inválido')
    .isLength({ max: 150 }).withMessage('El correo no puede exceder 150 caracteres')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('La contraseña es requerida')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .isLength({ max: 100 }).withMessage('La contraseña no puede exceder 100 caracteres'),

  body('rol_id')
    .notEmpty().withMessage('El rol es requerido')
    .isInt({ min: 1 }).withMessage('Rol inválido'),
];

const updateUserRules = [
  body('nombre')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('El nombre debe tener entre 2 y 100 caracteres'),

  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Formato de correo electrónico inválido')
    .isLength({ max: 150 }).withMessage('El correo no puede exceder 150 caracteres')
    .normalizeEmail(),

  body('rol_id')
    .optional()
    .isInt({ min: 1 }).withMessage('Rol inválido'),

  body('activo')
    .optional()
    .isBoolean().withMessage('El campo activo debe ser verdadero o falso'),
];

const changePasswordRules = [
  body('password')
    .notEmpty().withMessage('La nueva contraseña es requerida')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .isLength({ max: 100 }).withMessage('La contraseña no puede exceder 100 caracteres'),
];

module.exports = { createUserRules, updateUserRules, changePasswordRules };
