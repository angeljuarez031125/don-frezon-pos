const saleService = require('../services/saleService');

const saleController = {
  async getAll(req, res, next) {
    try {
      const { startDate, endDate, usuario_id, caja_id, cliente_id, estatus, folio, limit, offset } = req.query;
      const sales = await saleService.getAllSales({
        startDate,
        endDate,
        usuario_id: usuario_id ? Number(usuario_id) : null,
        caja_id: caja_id ? Number(caja_id) : null,
        cliente_id: cliente_id ? Number(cliente_id) : null,
        estatus,
        folio,
        limit,
        offset,
      });
      res.json({
        success: true,
        data: sales,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const sale = await saleService.getSaleById(req.params.id);
      res.json({
        success: true,
        data: sale,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const sale = await saleService.createSale(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Venta registrada exitosamente',
        data: sale,
      });
    } catch (error) {
      next(error);
    }
  },

  async cancel(req, res, next) {
    try {
      const { motivo } = req.body;
      const cancelled = await saleService.cancelSale(
        req.params.id,
        { motivo_cancelacion: motivo },
        req.user,
        req
      );
      res.json({
        success: true,
        message: 'Venta cancelada exitosamente y stock revertido',
        data: cancelled,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = saleController;
