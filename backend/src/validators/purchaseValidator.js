const { body } = require('express-validator');

const purchaseValidator = {
  create: [
    body('proveedor')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 200 })
      .withMessage('El proveedor no debe exceder 200 caracteres'),
    body('proveedor_id')
      .optional({ nullable: true }),
    body('numero_factura')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 50 }),
    body('fecha')
      .optional({ nullable: true })
      .isISO8601()
      .withMessage('Fecha inválida (YYYY-MM-DD)'),
    body('notas')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 }),
    body('detalles')
      .isArray({ min: 1 })
      .withMessage('La compra debe registrar al menos 1 insumo'),
    body('detalles.*.insumo_id')
      .isInt({ min: 1 })
      .withMessage('ID de insumo no válido'),
    body('detalles.*.cantidad')
      .isFloat({ gt: 0 })
      .withMessage('La cantidad debe ser mayor a 0'),
    body('detalles.*.costo_unitario')
      .isFloat({ min: 0 })
      .withMessage('El costo unitario debe ser mayor o igual a 0'),
    body('detalles.*.unidad_medida')
      .optional({ nullable: true })
      .isIn(['pieza','kilogramo','gramo','litro','mililitro','bolsa','caja','paquete','unidad'])
      .withMessage('Unidad de medida no válida'),
  ]
};

module.exports = purchaseValidator;
