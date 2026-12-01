const inventoryService = require('../services/inventoryService');

const inventoryController = {
  async getMovements(req, res, next) {
    try {
      const { insumoId, tipo, startDate, endDate, limit, offset } = req.query;
      const movements = await inventoryService.getMovements({
        insumoId: insumoId ? Number(insumoId) : null,
        tipo,
        startDate,
        endDate,
        limit,
        offset,
      });
      res.json({
        success: true,
        data: movements,
      });
    } catch (error) {
      next(error);
    }
  },

  async adjustStock(req, res, next) {
    try {
      const updatedSupply = await inventoryService.adjustStock(req.body, req.user, req);
      res.json({
        success: true,
        message: 'Ajuste de inventario realizado exitosamente',
        data: updatedSupply,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = inventoryController;
