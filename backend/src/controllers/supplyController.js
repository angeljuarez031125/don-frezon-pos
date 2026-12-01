const supplyService = require('../services/supplyService');

const supplyController = {
  async getAll(req, res, next) {
    try {
      const { search, lowStock } = req.query;
      const supplies = await supplyService.getAllSupplies(
        { search, lowStockOnly: lowStock === 'true' },
        req.user.rol
      );
      res.json({
        success: true,
        data: supplies,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const supply = await supplyService.getSupplyById(req.params.id);
      res.json({
        success: true,
        data: supply,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const supply = await supplyService.createSupply(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Insumo creado exitosamente',
        data: supply,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const supply = await supplyService.updateSupply(req.params.id, req.body, req.user, req);
      res.json({
        success: true,
        message: 'Insumo actualizado exitosamente',
        data: supply,
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleActive(req, res, next) {
    try {
      const supply = await supplyService.toggleActive(req.params.id, req.user, req);
      res.json({
        success: true,
        message: supply.activo ? 'Insumo activado' : 'Insumo desactivado',
        data: supply,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = supplyController;
