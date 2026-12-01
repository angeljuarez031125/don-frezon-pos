const supplierService = require('../services/supplierService');

const supplierController = {
  async getAll(req, res, next) {
    try {
      const { search } = req.query;
      const suppliers = await supplierService.getAllSuppliers({ search }, req.user.rol);
      res.json({
        success: true,
        data: suppliers,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const supplier = await supplierService.getSupplierById(req.params.id);
      res.json({
        success: true,
        data: supplier,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const supplier = await supplierService.createSupplier(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Proveedor registrado exitosamente',
        data: supplier,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const supplier = await supplierService.updateSupplier(req.params.id, req.body, req.user, req);
      res.json({
        success: true,
        message: 'Proveedor actualizado exitosamente',
        data: supplier,
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleActive(req, res, next) {
    try {
      const supplier = await supplierService.toggleActive(req.params.id, req.user, req);
      res.json({
        success: true,
        message: supplier.activo ? 'Proveedor activado' : 'Proveedor desactivado',
        data: supplier,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = supplierController;
