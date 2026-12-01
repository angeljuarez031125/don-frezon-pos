const configModel = require('../models/configModel');
const auditService = require('./auditService');

const configService = {
  async getAllSettings() {
    return configModel.getAll();
  },

  async getSetting(key) {
    return configModel.get(key);
  },

  async updateSetting(key, value, currentUser, req) {
    const previous = await configModel.get(key);
    const updated = await configModel.set(key, value);
    await auditService.log(req, {
      accion: 'ACTUALIZAR_CONFIGURACION',
      modulo: 'CONFIGURACION',
      descripcion: `Configuración "${key}" modificada`,
      datosAnteriores: { [key]: previous },
      datosNuevos: { [key]: updated },
    });
    return updated;
  }
};

module.exports = configService;
