const customerModel = require('../models/customerModel');
const auditService = require('./auditService');
const { NotFoundError, BadRequestError } = require('../utils/errors');

const customerService = {
  async getAllCustomers(filters) {
    return customerModel.findAll(filters);
  },

  async getCustomerById(id) {
    const customer = await customerModel.findById(id);
    if (!customer) throw new NotFoundError('Cliente no encontrado');
    return customer;
  },

  async createCustomer(data, currentUser, req) {
    if (!data.nombre || !data.nombre.trim()) {
      throw new BadRequestError('El nombre del cliente es obligatorio');
    }
    const customer = await customerModel.create(data);
    await auditService.log(req, {
      accion: 'CREAR_CLIENTE',
      modulo: 'CLIENTES',
      registroId: customer.id,
      descripcion: `Cliente creado: ${customer.nombre}`,
    });
    return customer;
  },

  async updateCustomer(id, data, currentUser, req) {
    const existing = await this.getCustomerById(id);
    const updated = await customerModel.update(id, data);
    await auditService.log(req, {
      accion: 'ACTUALIZAR_CLIENTE',
      modulo: 'CLIENTES',
      registroId: id,
      descripcion: `Cliente actualizado: ${updated.nombre}`,
      datosAnteriores: existing,
      datosNuevos: updated,
    });
    return updated;
  },

  async deleteCustomer(id, currentUser, req) {
    await this.getCustomerById(id);
    await customerModel.delete(id);
    await auditService.log(req, {
      accion: 'ELIMINAR_CLIENTE',
      modulo: 'CLIENTES',
      registroId: id,
      descripcion: `Cliente desactivado ID: ${id}`,
    });
    return true;
  }
};

module.exports = customerService;
