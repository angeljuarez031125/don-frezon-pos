const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
const { ConflictError, NotFoundError, BadRequestError } = require('../utils/errors');
const auditService = require('./auditService');

const productService = {
  async getAllProducts({ search, categoriaId }, userRole) {
    const includeInactive = userRole === 'ADMIN' || userRole === 'ENCARGADO';
    return await productModel.findAll({ includeInactive, search, categoriaId });
  },

  async getProductById(id) {
    const product = await productModel.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }
    return product;
  },

  async createProduct(productData, currentUser, req) {
    // Check category exists
    const category = await categoryModel.findById(productData.categoria_id);
    if (!category || !category.activo) {
      throw new BadRequestError('Categoría no existe o está inactiva');
    }

    const existingName = await productModel.findByName(productData.nombre);
    if (existingName) {
      throw new ConflictError('Ya existe un producto con este nombre');
    }

    if (productData.codigo) {
      const existingCode = await productModel.findByCode(productData.codigo);
      if (existingCode) {
        throw new ConflictError('Ya existe un producto con este código');
      }
    }

    const newProduct = await productModel.create(productData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'CREAR',
      tablaAfectada: 'productos',
      registroId: newProduct.id,
      datosNuevos: newProduct,
      req,
    });

    return newProduct;
  },

  async updateProduct(id, productData, currentUser, req) {
    const product = await productModel.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }

    if (productData.categoria_id) {
      const category = await categoryModel.findById(productData.categoria_id);
      if (!category) {
        throw new BadRequestError('Categoría especificada no existe');
      }
    }

    if (productData.nombre) {
      const existingName = await productModel.findByName(productData.nombre, id);
      if (existingName) {
        throw new ConflictError('Ya existe un producto con este nombre');
      }
    }

    if (productData.codigo) {
      const existingCode = await productModel.findByCode(productData.codigo, id);
      if (existingCode) {
        throw new ConflictError('Ya existe un producto con este código');
      }
    }

    const updated = await productModel.update(id, productData);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'ACTUALIZAR',
      tablaAfectada: 'productos',
      registroId: id,
      datosAnteriores: product,
      datosNuevos: updated,
      req,
    });

    return updated;
  },

  async toggleActive(id, currentUser, req) {
    const product = await productModel.findById(id);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }

    const updated = await productModel.toggleActive(id);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: updated.activo ? 'ACTIVAR' : 'DESACTIVAR',
      tablaAfectada: 'productos',
      registroId: id,
      datosAnteriores: product,
      datosNuevos: updated,
      req,
    });

    return updated;
  }
};

module.exports = productService;
