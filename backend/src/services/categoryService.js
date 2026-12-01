const categoryModel = require('../models/categoryModel');
const { ConflictError, NotFoundError, BadRequestError } = require('../utils/errors');
const auditService = require('./auditService');

const categoryService = {
  async getAllCategories(userRole) {
    const includeInactive = userRole === 'ADMIN' || userRole === 'ENCARGADO';
    return await categoryModel.findAll({ includeInactive });
  },

  async getCategoryById(id) {
    const category = await categoryModel.findById(id);
    if (!category) {
      throw new NotFoundError('Categoría no encontrada');
    }
    return category;
  },

  async createCategory(categoryData, currentUser, req) {
    const existing = await categoryModel.findByName(categoryData.nombre);
    if (existing) {
      throw new ConflictError('Ya existe una categoría con ese nombre');
    }

    const newCategory = await categoryModel.create(categoryData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'CREAR',
      tablaAfectada: 'categorias',
      registroId: newCategory.id,
      datosNuevos: newCategory,
      req,
    });

    return newCategory;
  },

  async updateCategory(id, categoryData, currentUser, req) {
    const category = await categoryModel.findById(id);
    if (!category) {
      throw new NotFoundError('Categoría no encontrada');
    }

    if (categoryData.nombre) {
      const existing = await categoryModel.findByName(categoryData.nombre, id);
      if (existing) {
        throw new ConflictError('Ya existe una categoría con ese nombre');
      }
    }

    const updated = await categoryModel.update(id, categoryData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'ACTUALIZAR',
      tablaAfectada: 'categorias',
      registroId: id,
      datosAnteriores: category,
      datosNuevos: updated,
      req,
    });

    return updated;
  },

  async toggleActive(id, currentUser, req) {
    const category = await categoryModel.findById(id);
    if (!category) {
      throw new NotFoundError('Categoría no encontrada');
    }

    const updated = await categoryModel.toggleActive(id);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: updated.activo ? 'ACTIVAR' : 'DESACTIVAR',
      tablaAfectada: 'categorias',
      registroId: id,
      datosAnteriores: category,
      datosNuevos: updated,
      req,
    });

    return updated;
  }
};

module.exports = categoryService;
