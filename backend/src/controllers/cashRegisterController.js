const cashRegisterService = require('../services/cashRegisterService');

const cashRegisterController = {
  async getActive(req, res, next) {
    try {
      const session = await cashRegisterService.getActiveSession(req.user.id);
      res.json({
        success: true,
        data: session,
      });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const session = await cashRegisterService.getSessionById(req.params.id);
      res.json({
        success: true,
        data: session,
      });
    } catch (error) {
      next(error);
    }
  },

  async open(req, res, next) {
    try {
      const session = await cashRegisterService.openSession(
        {
          usuario_id: req.user.id,
          monto_inicial: req.body.monto_inicial,
          notas: req.body.notas,
        },
        req
      );
      res.status(201).json({
        success: true,
        message: 'Caja abierta exitosamente',
        data: session,
      });
    } catch (error) {
      next(error);
    }
  },

  async addMovement(req, res, next) {
    try {
      const summary = await cashRegisterService.addMovement(
        {
          caja_id: req.params.id,
          tipo: req.body.tipo,
          metodo_pago: req.body.metodo_pago,
          monto: req.body.monto,
          descripcion: req.body.descripcion,
        },
        req
      );
      res.json({
        success: true,
        message: 'Movimiento registrado correctamente',
        data: summary,
      });
    } catch (error) {
      next(error);
    }
  },

  async getSummary(req, res, next) {
    try {
      const summary = await cashRegisterService.getSummary(req.params.id);
      res.json({
        success: true,
        data: summary,
      });
    } catch (error) {
      next(error);
    }
  },

  async close(req, res, next) {
    try {
      const closed = await cashRegisterService.closeSession(
        req.params.id,
        {
          monto_final_contado: req.body.monto_final_contado,
          notas: req.body.notas,
        },
        req
      );
      res.json({
        success: true,
        message: 'Caja cerrada exitosamente',
        data: closed,
      });
    } catch (error) {
      next(error);
    }
  },

  async getHistory(req, res, next) {
    try {
      const { startDate, endDate, usuario_id, estatus, limit, offset } = req.query;
      const history = await cashRegisterService.getHistory({
        startDate,
        endDate,
        usuario_id: usuario_id ? Number(usuario_id) : null,
        estatus,
        limit,
        offset,
      });
      res.json({
        success: true,
        data: history,
      });
    } catch (error) {
      next(error);
    }
  }
};

module.exports = cashRegisterController;
