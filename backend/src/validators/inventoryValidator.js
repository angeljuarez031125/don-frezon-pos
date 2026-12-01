const { body } = require('express-validator');

const inventoryValidator = {
  adjust: [
    body('insumo_id')
      .notEmpty()
      .isInt({ min: 1 })
      .withMessage('ID de insumo no válido'),
    body('tipo_movimiento')
      .trim()
      .isIn(['ENTRADA', 'SALIDA', 'AJUSTE'])
      .withMessage('Tipo de movimiento debe ser ENTRADA, SALIDA o AJUSTE'),
    body('cantidad')
      .isFloat({ min: 0 })
      .withMessage('La cantidad debe ser un número mayor o igual a 0'),
    body('motivo')
      .trim()
      .notEmpty()
      .withMessage('El motivo del ajuste es requerido')
      .isLength({ max: 255 }),
  ]
};

module.exports = inventoryValidator;
