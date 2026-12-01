const productService = require('../services/productService');

const productController = {
  async getAll(req, res, next) {
    try {
      const { search, categoriaId } = req.query;
      const products = await productService.getAllProducts(
        { search, categoriaId: categoriaId ? Number(categoriaId) : null },
        req.user.rol
      );
      res.json({
        success: true,
        data: products,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const product = await productService.getProductById(req.params.id);
      res.json({
        success: true,
        data: product,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const product = await productService.createProduct(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Producto creado exitosamente',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const product = await productService.updateProduct(req.params.id, req.body, req.user, req);
      res.json({
        success: true,
        message: 'Producto actualizado exitosamente',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleActive(req, res, next) {
    try {
      const product = await productService.toggleActive(req.params.id, req.user, req);
      res.json({
        success: true,
        message: product.activo ? 'Producto activado' : 'Producto desactivado',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = productController;
