const purchaseModel = require('../models/purchaseModel');
const recipeService = require('./recipeService');
const { NotFoundError, BadRequestError } = require('../utils/errors');
const auditService = require('./auditService');

const purchaseService = {
  async getAllPurchases(params) {
    return await purchaseModel.findAll(params);
  },

  async getPurchaseById(id) {
    const purchase = await purchaseModel.findById(id);
    if (!purchase) {
      throw new NotFoundError('Compra no encontrada');
    }
    return purchase;
  },

  async registerPurchase(purchaseData, currentUser, req) {
    if (!purchaseData.detalles || purchaseData.detalles.length === 0) {
      throw new BadRequestError('La compra debe contener al menos un insumo');
    }

    const purchase = await purchaseModel.createPurchase({
      ...purchaseData,
      usuario_id: currentUser.id,
    });

    // Recalculate product estimated costs because supply average costs updated
    try {
      await recipeService.recalculateProductCosts();
    } catch (err) {
      // Non-blocking error logging
      console.error('Error recalculating product costs after purchase:', err);
    }

    await auditService.log({
      usuarioId: currentUser.id,
      accion: 'REGISTRAR_COMPRA',
      tablaAfectada: 'compras',
      registroId: purchase.id,
      datosNuevos: purchase,
      req,
    });

    return purchase;
  }
};

module.exports = purchaseService;
