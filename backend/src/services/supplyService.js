const supplyModel = require('../models/supplyModel');
const { ConflictError, NotFoundError } = require('../utils/errors');
const auditService = require('./auditService');

const supplyService = {
  async getAllSupplies({ search, lowStockOnly }, userRole) {
    const includeInactive = userRole === 'ADMIN' || userRole === 'ENCARGADO';
    return await supplyModel.findAll({ includeInactive, search, lowStockOnly });
  },

  async getSupplyById(id) {
    const supply = await supplyModel.findById(id);
    if (!supply) {
      throw new NotFoundError('Insumo no encontrado');
    }
    return supply;
  },

  async createSupply(supplyData, currentUser, req) {
    const existingName = await supplyModel.findByName(supplyData.nombre);
    if (existingName) {
      throw new ConflictError('Ya existe un insumo con este nombre');
    }

    if (supplyData.codigo) {
      const existingCode = await supplyModel.findByCode(supplyData.codigo);
      if (existingCode) {
        throw new ConflictError('Ya existe un insumo con este código');
      }
    }

    const newSupply = await supplyModel.create(supplyData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'CREAR',
      tablaAfectada: 'insumos',
      registroId: newSupply.id,
      datosNuevos: newSupply,
      req,
    });

    return newSupply;
  },

  async updateSupply(id, supplyData, currentUser, req) {
    const supply = await supplyModel.findById(id);
    if (!supply) {
      throw new NotFoundError('Insumo no encontrado');
    }

    if (supplyData.nombre) {
      const existingName = await supplyModel.findByName(supplyData.nombre, id);
      if (existingName) {
        throw new ConflictError('Ya existe un insumo con este nombre');
      }
    }

    if (supplyData.codigo) {
      const existingCode = await supplyModel.findByCode(supplyData.codigo, id);
      if (existingCode) {
        throw new ConflictError('Ya existe un insumo con este código');
      }
    }

    const updated = await supplyModel.update(id, supplyData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'ACTUALIZAR',
      tablaAfectada: 'insumos',
      registroId: id,
      datosAnteriores: supply,
      datosNuevos: updated,
      req,
    });

    return updated;
  },

  async toggleActive(id, currentUser, req) {
    const supply = await supplyModel.findById(id);
    if (!supply) {
      throw new NotFoundError('Insumo no encontrado');
    }

    const updated = await supplyModel.toggleActive(id);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: updated.activo ? 'ACTIVAR' : 'DESACTIVAR',
      tablaAfectada: 'insumos',
      registroId: id,
      datosAnteriores: supply,
      datosNuevos: updated,
      req,
    });

    return updated;
  }
};

module.exports = supplyService;
