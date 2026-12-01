const { body } = require('express-validator');

const cashRegisterValidator = {
  open: [
    body('monto_inicial')
      .isFloat({ min: 0 })
      .withMessage('El monto inicial debe ser un número mayor o igual a 0'),
    body('notas')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
  ],
  movement: [
    body('tipo')
      .isIn(['RETIRO', 'DEPOSITO'])
      .withMessage('El tipo de movimiento debe ser RETIRO o DEPOSITO'),
    body('monto')
      .isFloat({ gt: 0 })
      .withMessage('El monto debe ser mayor a 0'),
    body('metodo_pago')
      .optional()
      .isIn(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'])
      .withMessage('Método de pago no válido'),
    body('descripcion')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 }),
  ],
  close: [
    body('monto_final_contado')
      .isFloat({ min: 0 })
      .withMessage('El monto contado debe ser mayor o igual a 0'),
    body('notas')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
  ]
};

module.exports = cashRegisterValidator;
