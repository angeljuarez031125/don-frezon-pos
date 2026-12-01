const saleModel = require('../models/saleModel');
const cashRegisterModel = require('../models/cashRegisterModel');
const auditService = require('./auditService');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const saleService = {
  async getAllSales(filters) {
    return saleModel.findAll(filters);
  },

  async getSaleById(id) {
    const sale = await saleModel.findById(id);
    if (!sale) throw new NotFoundError('Venta no encontrada');
    return sale;
  },

  async createSale(saleData, currentUser, req) {
    if (!saleData.items || !Array.isArray(saleData.items) || saleData.items.length === 0) {
      throw new BadRequestError('La venta debe incluir al menos un producto');
    }

    if (!saleData.pagos || !Array.isArray(saleData.pagos) || saleData.pagos.length === 0) {
      throw new BadRequestError('La venta debe incluir al menos una forma de pago');
    }

    // Auto-detect open cash register if caja_id not provided
    let cajaId = saleData.caja_id;
    if (!cajaId) {
      const activeSession = await cashRegisterModel.getActiveSession(currentUser.id);
      if (activeSession) {
        cajaId = activeSession.id;
      }
    }

    const sale = await saleModel.createSale({
      ...saleData,
      caja_id: cajaId,
      usuario_id: currentUser.id,
    });

    await auditService.log(req, {
      accion: 'REGISTRAR_VENTA',
      modulo: 'VENTAS',
      registroId: sale.id,
      descripcion: `Venta registrada Folio: ${sale.folio} por un total de $${sale.total}`,
      datosNuevos: {
        folio: sale.folio,
        total: sale.total,
        itemsCount: sale.items?.length,
      },
    });

    return sale;
  },

  async cancelSale(id, { motivo_cancelacion }, currentUser, req) {
    const cancelled = await saleModel.cancelSale(id, {
      motivo_cancelacion,
      cancelado_por: currentUser.id,
    });

    await auditService.log(req, {
      accion: 'CANCELAR_VENTA',
      modulo: 'VENTAS',
      registroId: id,
      descripcion: `Venta cancelada Folio: ${cancelled.folio}. Motivo: ${motivo_cancelacion}`,
    });

    return cancelled;
  }
};

module.exports = saleService;
