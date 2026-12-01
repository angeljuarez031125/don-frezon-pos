const customerService = require('../services/customerService');

const customerController = {
  async getAll(req, res, next) {
    try {
      const { search, limit, offset, includeInactive } = req.query;
      const customers = await customerService.getAllCustomers({
        search,
        limit,
        offset,
        includeInactive: includeInactive === 'true',
      });
      res.json({
        success: true,
        data: customers,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const customer = await customerService.getCustomerById(req.params.id);
      res.json({
        success: true,
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const customer = await customerService.createCustomer(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Cliente registrado exitosamente',
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const customer = await customerService.updateCustomer(req.params.id, req.body, req.user, req);
      res.json({
        success: true,
        message: 'Cliente actualizado exitosamente',
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      await customerService.deleteCustomer(req.params.id, req.user, req);
      res.json({
        success: true,
        message: 'Cliente eliminado exitosamente',
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = customerController;
