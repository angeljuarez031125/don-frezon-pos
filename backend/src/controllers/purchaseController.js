const purchaseService = require('../services/purchaseService');

const purchaseController = {
  async getAll(req, res, next) {
    try {
      const { startDate, endDate, proveedorId, limit, offset } = req.query;
      const purchases = await purchaseService.getAllPurchases({
        startDate,
        endDate,
        proveedorId: proveedorId ? Number(proveedorId) : null,
        limit,
        offset,
      });
      res.json({
        success: true,
        data: purchases,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const purchase = await purchaseService.getPurchaseById(req.params.id);
      res.json({
        success: true,
        data: purchase,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const purchase = await purchaseService.registerPurchase(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Compra registrada exitosamente e inventario actualizado',
        data: purchase,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = purchaseController;
