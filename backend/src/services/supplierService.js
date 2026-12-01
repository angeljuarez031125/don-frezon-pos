const supplierModel = require('../models/supplierModel');
const { NotFoundError } = require('../utils/errors');
const auditService = require('./auditService');

const supplierService = {
  async getAllSuppliers({ search }, userRole) {
    const includeInactive = userRole === 'ADMIN' || userRole === 'ENCARGADO';
    return await supplierModel.findAll({ includeInactive, search });
  },

  async getSupplierById(id) {
    const supplier = await supplierModel.findById(id);
    if (!supplier) {
      throw new NotFoundError('Proveedor no encontrado');
    }
    return supplier;
  },

  async createSupplier(supplierData, currentUser, req) {
    const newSupplier = await supplierModel.create(supplierData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'CREAR',
      tablaAfectada: 'proveedores',
      registroId: newSupplier.id,
      datosNuevos: newSupplier,
      req,
    });

    return newSupplier;
  },

  async updateSupplier(id, supplierData, currentUser, req) {
    const supplier = await supplierModel.findById(id);
    if (!supplier) {
      throw new NotFoundError('Proveedor no encontrado');
    }

    const updated = await supplierModel.update(id, supplierData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'ACTUALIZAR',
      tablaAfectada: 'proveedores',
      registroId: id,
      datosAnteriores: supplier,
      datosNuevos: updated,
      req,
    });

    return updated;
  },

  async toggleActive(id, currentUser, req) {
    const supplier = await supplierModel.findById(id);
    if (!supplier) {
      throw new NotFoundError('Proveedor no encontrado');
    }

    const updated = await supplierModel.toggleActive(id);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: updated.activo ? 'ACTIVAR' : 'DESACTIVAR',
      tablaAfectada: 'proveedores',
      registroId: id,
      datosAnteriores: supplier,
      datosNuevos: updated,
      req,
    });

    return updated;
  }
};

module.exports = supplierService;
