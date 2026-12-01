const recipeModel = require('../models/recipeModel');
const productModel = require('../models/productModel');
const supplyModel = require('../models/supplyModel');
const { calculateIngredientCost } = require('../utils/unitConverter');
const { NotFoundError, BadRequestError } = require('../utils/errors');
const auditService = require('./auditService');

const recipeService = {
  async getAllRecipes({ search }) {
    return await recipeModel.findAll({ search });
  },

  async getRecipeById(id) {
    const recipe = await recipeModel.findById(id);
    if (!recipe) {
      throw new NotFoundError('Receta no encontrada');
    }
    return recipe;
  },

  async getRecipeByProductId(productId) {
    const recipe = await recipeModel.findByProductId(productId);
    if (!recipe) {
      throw new NotFoundError('No existe receta configurada para este producto');
    }
    return recipe;
  },

  async saveRecipe(productId, recipeData, currentUser, req) {
    const product = await productModel.findById(productId);
    if (!product) {
      throw new NotFoundError('Producto no encontrado');
    }

    if (!recipeData.ingredientes || recipeData.ingredientes.length === 0) {
      throw new BadRequestError('La receta debe contener al menos un ingrediente (insumo)');
    }

    // Verify all insumos exist and calculate estimated product cost
    let totalCostoEstimado = 0;
    for (const item of recipeData.ingredientes) {
      const supply = await supplyModel.findById(item.insumo_id);
      if (!supply) {
        throw new BadRequestError(`Insumo ID ${item.insumo_id} no existe`);
      }
      const itemCost = calculateIngredientCost(
        item.cantidad,
        item.unidad_medida,
        supply.unidad_medida,
        supply.costo_promedio
      );
      totalCostoEstimado += itemCost;
    }

    const recipeName = recipeData.nombre || `Receta - ${product.nombre}`;

    const savedRecipe = await recipeModel.saveRecipe(productId, {
      nombre: recipeName,
      instrucciones: recipeData.instrucciones,
      ingredientes: recipeData.ingredientes,
    });

    // Update product estimated cost
    await productModel.updateEstimatedCost(productId, totalCostoEstimado.toFixed(2));

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'GUARDAR_RECETA',
      tablaAfectada: 'recetas',
      registroId: savedRecipe.id,
      datosNuevos: savedRecipe,
      req,
    });

    return savedRecipe;
  },

  async recalculateProductCosts() {
    // Utility to recalculate estimated cost for all products with recipes
    const recipes = await recipeModel.findAll();
    for (const r of recipes) {
      const fullRecipe = await recipeModel.findById(r.id);
      if (fullRecipe && fullRecipe.ingredientes) {
        let totalCostoEstimado = 0;
        for (const ing of fullRecipe.ingredientes) {
          const itemCost = calculateIngredientCost(
            ing.cantidad,
            ing.unidad_medida,
            ing.insumo_unidad_base,
            ing.insumo_costo_promedio
          );
          totalCostoEstimado += itemCost;
        }
        await productModel.updateEstimatedCost(fullRecipe.producto_id, totalCostoEstimado.toFixed(2));
      }
    }
  },

  async deleteRecipe(id, currentUser, req) {
    const recipe = await recipeModel.findById(id);
    if (!recipe) {
      throw new NotFoundError('Receta no encontrada');
    }

    await recipeModel.deleteRecipe(id);
    await productModel.updateEstimatedCost(recipe.producto_id, 0);

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'ELIMINAR_RECETA',
      tablaAfectada: 'recetas',
      registroId: id,
      datosAnteriores: recipe,
      req,
    });

    return true;
  }
};

module.exports = recipeService;
