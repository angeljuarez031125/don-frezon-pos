const cashRegisterModel = require('../models/cashRegisterModel');
const auditService = require('./auditService');
const { BadRequestError, NotFoundError } = require('../utils/errors');

const cashRegisterService = {
  async getActiveSession(usuario_id) {
    return cashRegisterModel.getActiveSession(usuario_id);
  },

  async getSessionById(id) {
    const session = await cashRegisterModel.findById(id);
    if (!session) throw new NotFoundError('Sesión de caja no encontrada');
    return session;
  },

  async openSession({ usuario_id, monto_inicial, notas }, req) {
    const session = await cashRegisterModel.openSession({
      usuario_id,
      monto_inicial: Number(monto_inicial) || 0,
      notas,
    });

    await auditService.log(req, {
      accion: 'APERTURA_CAJA',
      modulo: 'CAJA',
      registroId: session.id,
      descripcion: `Apertura de caja con fondo inicial de $${Number(monto_inicial).toFixed(2)}`,
      datosNuevos: session,
    });

    return session;
  },

  async addMovement({ caja_id, tipo, metodo_pago, monto, descripcion }, req) {
    if (!['RETIRO', 'DEPOSITO'].includes(tipo)) {
      throw new BadRequestError('El tipo de movimiento manual debe ser RETIRO o DEPOSITO');
    }
    const numMonto = Number(monto);
    if (isNaN(numMonto) || numMonto <= 0) {
      throw new BadRequestError('El monto debe ser un número positivo');
    }

    const session = await cashRegisterModel.findById(caja_id);
    if (!session) throw new NotFoundError('Caja no encontrada');
    if (session.estatus !== 'ABIERTA') throw new BadRequestError('La caja se encuentra cerrada');

    const id = await cashRegisterModel.addMovement({
      caja_id,
      tipo,
      metodo_pago: metodo_pago || 'EFECTIVO',
      monto: numMonto,
      descripcion,
    });

    await auditService.log(req, {
      accion: `MOVIMIENTO_CAJA_${tipo}`,
      modulo: 'CAJA',
      registroId: caja_id,
      descripcion: `${tipo}: $${numMonto.toFixed(2)} - ${descripcion || 'Sin descripción'}`,
    });

    return cashRegisterModel.getSessionSummary(caja_id);
  },

  async getSummary(caja_id) {
    const summary = await cashRegisterModel.getSessionSummary(caja_id);
    if (!summary) throw new NotFoundError('Caja no encontrada');
    return summary;
  },

  async closeSession(caja_id, { monto_final_contado, notas }, req) {
    const closedSession = await cashRegisterModel.closeSession(caja_id, {
      monto_final_contado: Number(monto_final_contado) || 0,
      notas,
    });

    await auditService.log(req, {
      accion: 'CIERRE_CAJA',
      modulo: 'CAJA',
      registroId: caja_id,
      descripcion: `Cierre de caja. Contado: $${Number(monto_final_contado).toFixed(2)}, Diferencia: $${closedSession.diferencia}`,
      datosNuevos: closedSession,
    });

    return closedSession;
  },

  async getHistory(filters) {
    return cashRegisterModel.findAll(filters);
  }
};

module.exports = cashRegisterService;
