const auditService = require('../services/auditService');

const auditController = {
  async getLog(req, res, next) {
    try {
      const { usuarioId, accion, modulo, startDate, endDate, limit, offset } = req.query;
      const logs = await auditService.getLog({
        usuarioId: usuarioId ? Number(usuarioId) : null,
        accion,
        modulo,
        startDate,
        endDate,
        limit,
        offset,
      });
      res.json({
        success: true,
        data: logs,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = auditController;
