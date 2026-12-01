const configService = require('../services/configService');

const configController = {
  async getAll(req, res, next) {
    try {
      const settings = await configService.getAllSettings();
      res.json({
        success: true,
        data: settings,
      });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const { clave, valor } = req.body;
      const updated = await configService.updateSetting(clave, valor, req.user, req);
      res.json({
        success: true,
        message: 'Configuración actualizada exitosamente',
        data: { clave, valor: updated },
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = configController;
