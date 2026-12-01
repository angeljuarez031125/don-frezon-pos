const inventoryModel = require('../models/inventoryModel');
const supplyModel = require('../models/supplyModel');
const pool = require('../config/database');
const { NotFoundError, BadRequestError } = require('../utils/errors');
const auditService = require('./auditService');

const inventoryService = {
  async getMovements(params) {
    return await inventoryModel.findAllMovements(params);
  },

  async adjustStock({ insumo_id, tipo_movimiento, cantidad, motivo }, currentUser, req) {
    const supply = await supplyModel.findById(insumo_id);
    if (!supply) {
      throw new NotFoundError('Insumo no encontrado');
    }

    const qty = Number(cantidad);
    if (isNaN(qty) || qty <= 0) {
      throw new BadRequestError('La cantidad debe ser un número mayor a 0');
    }

    const currentStock = Number(supply.stock_actual);
    let newStock = currentStock;

    if (tipo_movimiento === 'ENTRADA') {
      newStock = currentStock + qty;
    } else if (tipo_movimiento === 'SALIDA') {
      if (currentStock < qty) {
        throw new BadRequestError(`Stock insuficiente. Stock actual: ${currentStock} ${supply.unidad_medida}`);
      }
      newStock = currentStock - qty;
    } else if (tipo_movimiento === 'AJUSTE') {
      // Direct adjustment sets new stock level
      newStock = qty;
    } else {
      throw new BadRequestError('Tipo de movimiento no válido. Debe ser ENTRADA, SALIDA o AJUSTE');
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Update supply stock
      await connection.query('UPDATE insumos SET stock_actual = ? WHERE id = ?', [newStock, insumo_id]);

      // Calculate quantity diff for movement record
      const diffQty = Math.abs(newStock - currentStock);

      // Register movement
      await inventoryModel.registerMovement(
        {
          insumo_id,
          usuario_id: currentUser.id,
          tipo_movimiento,
          cantidad: diffQty,
          motivo: motivo || 'Ajuste manual de inventario',
          stock_anterior: currentStock,
          stock_nuevo: newStock,
        },
        connection
      );

      await connection.commit();
      connection.release();

      const updatedSupply = await supplyModel.findById(insumo_id);

      await auditService.log({
        usuarioId: currentUser.id,
        accion: 'AJUSTAR_INVENTARIO',
        tablaAfectada: 'insumos',
        registroId: insumo_id,
        datosAnteriores: supply,
        datosNuevos: updatedSupply,
        req,
      });

      return updatedSupply;
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  }
};

module.exports = inventoryService;
