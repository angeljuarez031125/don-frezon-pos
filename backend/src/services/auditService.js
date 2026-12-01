const auditModel = require('../models/auditModel');
const logger = require('../utils/logger');

/**
 * Audit service — logs critical actions.
 * Used across all modules for consistent audit trail.
 */
const auditService = {
  /**
   * Log an audit action.
   * @param {Object} req - Express request (for IP and user-agent)
   * @param {Object} params
   * @param {string} params.accion - Action performed (e.g., 'LOGIN', 'CREAR_PRODUCTO')
   * @param {string} params.modulo - Module name (e.g., 'AUTH', 'PRODUCTOS')
   * @param {number} [params.registroId] - Related record ID
   * @param {string} [params.descripcion] - Human-readable description
   * @param {Object} [params.datosAnteriores] - Previous state (for updates)
   * @param {Object} [params.datosNuevos] - New state (for creates/updates)
   */
  async log(req, { accion, modulo, registroId, descripcion, datosAnteriores, datosNuevos }) {
    try {
      const usuarioId = req.user?.id || null;
      const ip = req.ip || req.connection?.remoteAddress || null;
      const userAgent = req.headers?.['user-agent'] || null;

      await auditModel.create({
        usuarioId,
        accion,
        modulo,
        registroId,
        descripcion,
        datosAnteriores,
        datosNuevos,
        ip,
        userAgent,
      });
    } catch (error) {
      // Audit logging should never crash the application
      logger.error('Error writing audit log:', error.message);
    }
  },

  /**
   * Query audit log.
   */
  async getLog(filters) {
    return auditModel.findAll(filters);
  },
};

module.exports = auditService;
