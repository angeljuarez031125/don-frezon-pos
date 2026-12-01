const categoryService = require('../services/categoryService');

const categoryController = {
  async getAll(req, res, next) {
    try {
      const categories = await categoryService.getAllCategories(req.user.rol);
      res.json({
        success: true,
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const category = await categoryService.getCategoryById(req.params.id);
      res.json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const category = await categoryService.createCategory(req.body, req.user, req);
      res.status(201).json({
        success: true,
        message: 'Categoría creada exitosamente',
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const category = await categoryService.updateCategory(req.params.id, req.body, req.user, req);
      res.json({
        success: true,
        message: 'Categoría actualizada exitosamente',
        data: category,
      });
    } catch (error) {
      next(error);
    }
  },

  async toggleActive(req, res, next) {
    try {
      const category = await categoryService.toggleActive(req.params.id, req.user, req);
      res.json({
        success: true,
        message: category.activo ? 'Categoría activada' : 'Categoría desactivada',
        data: category,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = categoryController;
