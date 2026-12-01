const recipeService = require('../services/recipeService');

const recipeController = {
  async getAll(req, res, next) {
    try {
      const { search } = req.query;
      const recipes = await recipeService.getAllRecipes({ search });
      res.json({
        success: true,
        data: recipes,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const recipe = await recipeService.getRecipeById(req.params.id);
      res.json({
        success: true,
        data: recipe,
      });
    } catch (error) {
      next(error);
    }
  },

  async getByProductId(req, res, next) {
    try {
      const recipe = await recipeService.getRecipeByProductId(req.params.productId);
      res.json({
        success: true,
        data: recipe,
      });
    } catch (error) {
      next(error);
    }
  },

  async save(req, res, next) {
    try {
      const productId = req.params.productId;
      const recipe = await recipeService.saveRecipe(productId, req.body, req.user, req);
      res.status(200).json({
        success: true,
        message: 'Receta guardada exitosamente',
        data: recipe,
      });
    } catch (error) {
      next(error);
    }
  },

  async delete(req, res, next) {
    try {
      await recipeService.deleteRecipe(req.params.id, req.user, req);
      res.json({
        success: true,
        message: 'Receta eliminada exitosamente',
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = recipeController;
