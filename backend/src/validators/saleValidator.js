const { body } = require('express-validator');

const saleValidator = {
  create: [
    body('items')
      .isArray({ min: 1 })
      .withMessage('La venta debe incluir al menos un producto'),
    body('items.*.producto_id')
      .isInt({ min: 1 })
      .withMessage('ID de producto no válido'),
    body('items.*.cantidad')
      .isInt({ min: 1 })
      .withMessage('La cantidad debe ser un entero mayor o igual a 1'),
    body('items.*.precio_unitario')
      .isFloat({ min: 0 })
      .withMessage('El precio unitario debe ser mayor o igual a 0'),
    body('pagos')
      .isArray({ min: 1 })
      .withMessage('La venta debe incluir al menos un pago'),
    body('pagos.*.metodo_pago')
      .isIn(['EFECTIVO', 'TARJETA', 'TRANSFERENCIA'])
      .withMessage('Método de pago no válido (EFECTIVO, TARJETA, TRANSFERENCIA)'),
    body('pagos.*.monto')
      .isFloat({ gt: 0 })
      .withMessage('El monto de pago debe ser mayor a 0'),
    body('descuento')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('El descuento no puede ser negativo'),
    body('caja_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('cliente_id')
      .optional({ nullable: true })
      .isInt({ min: 1 }),
    body('idempotency_key')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 100 }),
    body('notas')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
  ],
  cancel: [
    body('motivo')
      .trim()
      .notEmpty()
      .withMessage('Debes ingresar un motivo para la cancelación')
      .isLength({ max: 255 }),
  ]
};

module.exports = saleValidator;
