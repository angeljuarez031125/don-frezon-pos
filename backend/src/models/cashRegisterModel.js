const { pool } = require('../config/database');

const cashRegisterModel = {
  /**
   * Find an active (open) session. If usuario_id is passed, checks for that user,
   * otherwise checks if there is any open session.
   */
  async getActiveSession(usuario_id = null) {
    let query = `
      SELECT c.*, u.nombre as usuario_nombre, u.email as usuario_email
      FROM cajas c
      JOIN usuarios u ON c.usuario_id = u.id
      WHERE c.estatus = 'ABIERTA'
    `;
    const params = [];

    if (usuario_id) {
      query += ' AND c.usuario_id = ?';
      params.push(usuario_id);
    }

    query += ' ORDER BY c.id DESC LIMIT 1';
    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  },

  /**
   * Find session by ID with its user info.
   */
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT c.*, u.nombre as usuario_nombre, u.email as usuario_email
       FROM cajas c
       JOIN usuarios u ON c.usuario_id = u.id
       WHERE c.id = ?`,
      [id]
    );
    if (!rows[0]) return null;

    const session = rows[0];

    // Fetch movements
    const [movements] = await pool.query(
      `SELECT * FROM movimientos_caja WHERE caja_id = ? ORDER BY created_at ASC`,
      [id]
    );
    session.movimientos = movements;

    return session;
  },

  /**
   * Open a new cash register session.
   */
  async openSession({ usuario_id, monto_inicial = 0, notas = null }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Check if user already has an open session
      const [existing] = await connection.query(
        "SELECT id FROM cajas WHERE usuario_id = ? AND estatus = 'ABIERTA' LIMIT 1",
        [usuario_id]
      );
      if (existing.length > 0) {
        throw new Error('Ya tienes una caja abierta. Debes cerrarla antes de abrir una nueva.');
      }

      const initialAmount = Number(monto_inicial) || 0;

      // Create session
      const [result] = await connection.query(
        `INSERT INTO cajas (usuario_id, monto_inicial, estatus, notas)
         VALUES (?, ?, 'ABIERTA', ?)`,
        [usuario_id, initialAmount.toFixed(2), notas]
      );
      const cajaId = result.insertId;

      // Register APERTURA movement
      await connection.query(
        `INSERT INTO movimientos_caja (caja_id, tipo, metodo_pago, monto, descripcion)
         VALUES (?, 'APERTURA', 'EFECTIVO', ?, 'Fondo de apertura')`,
        [cajaId, initialAmount.toFixed(2)]
      );

      await connection.commit();
      connection.release();

      return this.findById(cajaId);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  },

  /**
   * Add a cash movement (RETIRO / DEPOSITO).
   */
  async addMovement({ caja_id, tipo, metodo_pago = 'EFECTIVO', monto, descripcion, venta_id = null }, connection = null) {
    const db = connection || pool;
    const [result] = await db.query(
      `INSERT INTO movimientos_caja (caja_id, venta_id, tipo, metodo_pago, monto, descripcion)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [caja_id, venta_id || null, tipo, metodo_pago, Number(monto).toFixed(2), descripcion || null]
    );
    return result.insertId;
  },

  /**
   * Get calculated financial summary of a session (open or closed).
   */
  async getSessionSummary(caja_id) {
    const session = await this.findById(caja_id);
    if (!session) return null;

    // Calculate sales sums for this caja
    const [salesSummary] = await pool.query(
      `SELECT 
        COUNT(DISTINCT v.id) as total_ventas,
        COALESCE(SUM(CASE WHEN p.metodo_pago = 'EFECTIVO' THEN p.monto ELSE 0 END), 0) as ventas_efectivo,
        COALESCE(SUM(CASE WHEN p.metodo_pago = 'TARJETA' THEN p.monto ELSE 0 END), 0) as ventas_tarjeta,
        COALESCE(SUM(CASE WHEN p.metodo_pago = 'TRANSFERENCIA' THEN p.monto ELSE 0 END), 0) as ventas_transferencia,
        COALESCE(SUM(p.monto), 0) as total_ingresos_ventas
       FROM ventas v
       JOIN pagos p ON v.id = p.venta_id
       WHERE v.caja_id = ? AND v.estatus = 'COMPLETADA'`,
      [caja_id]
    );

    // Calculate other movements (DEPOSITOS, RETIROS)
    const [otherMovs] = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN tipo = 'DEPOSITO' AND metodo_pago = 'EFECTIVO' THEN monto ELSE 0 END), 0) as depositos_efectivo,
        COALESCE(SUM(CASE WHEN tipo = 'RETIRO' AND metodo_pago = 'EFECTIVO' THEN monto ELSE 0 END), 0) as retiros_efectivo
       FROM movimientos_caja
       WHERE caja_id = ?`,
      [caja_id]
    );

    const s = salesSummary[0] || {};
    const m = otherMovs[0] || {};

    const montoInicial = Number(session.monto_inicial) || 0;
    const ventasEfectivo = Number(s.ventas_efectivo) || 0;
    const ventasTarjeta = Number(s.ventas_tarjeta) || 0;
    const ventasTransferencia = Number(s.ventas_transferencia) || 0;
    const depositosEfectivo = Number(m.depositos_efectivo) || 0;
    const retirosEfectivo = Number(m.retiros_efectivo) || 0;

    const montoEsperadoEfectivo = montoInicial + ventasEfectivo + depositosEfectivo - retirosEfectivo;

    return {
      session,
      monto_inicial: montoInicial,
      total_ventas: Number(s.total_ventas) || 0,
      ventas_efectivo: ventasEfectivo,
      ventas_tarjeta: ventasTarjeta,
      ventas_transferencia: ventasTransferencia,
      total_ventas_monto: ventasEfectivo + ventasTarjeta + ventasTransferencia,
      depositos_efectivo: depositosEfectivo,
      retiros_efectivo: retirosEfectivo,
      monto_esperado_efectivo: montoEsperadoEfectivo,
    };
  },

  /**
   * Close a cash register session (Corte de Caja).
   */
  async closeSession(caja_id, { monto_final_contado, notas }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [sessionRows] = await connection.query(
        "SELECT * FROM cajas WHERE id = ? FOR UPDATE",
        [caja_id]
      );
      if (sessionRows.length === 0) {
        throw new Error('Sesión de caja no encontrada');
      }
      if (sessionRows[0].estatus === 'CERRADA') {
        throw new Error('Esta caja ya se encuentra cerrada');
      }

      // Compute summary
      const summary = await this.getSessionSummary(caja_id);

      const contado = Number(monto_final_contado) || 0;
      const esperado = summary.monto_esperado_efectivo;
      const diferencia = contado - esperado;

      // Update session row
      await connection.query(
        `UPDATE cajas 
         SET monto_final_esperado = ?,
             monto_final_contado = ?,
             diferencia = ?,
             ventas_efectivo = ?,
             ventas_tarjeta = ?,
             ventas_transferencia = ?,
             total_ventas = ?,
             estatus = 'CERRADA',
             notas = COALESCE(?, notas),
             fecha_cierre = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          esperado.toFixed(2),
          contado.toFixed(2),
          diferencia.toFixed(2),
          summary.ventas_efectivo.toFixed(2),
          summary.ventas_tarjeta.toFixed(2),
          summary.ventas_transferencia.toFixed(2),
          summary.total_ventas,
          notas || null,
          caja_id
        ]
      );

      // Register CIERRE movement
      await connection.query(
        `INSERT INTO movimientos_caja (caja_id, tipo, metodo_pago, monto, descripcion)
         VALUES (?, 'CIERRE', 'EFECTIVO', ?, ?)`,
        [caja_id, contado.toFixed(2), `Cierre de caja - Diferencia: $${diferencia.toFixed(2)}`]
      );

      await connection.commit();
      connection.release();

      return this.findById(caja_id);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  },

  /**
   * Find list of sessions with filters.
   */
  async findAll({ startDate = null, endDate = null, usuario_id = null, estatus = null, limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT c.*, u.nombre as usuario_nombre
      FROM cajas c
      JOIN usuarios u ON c.usuario_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (usuario_id) {
      query += ' AND c.usuario_id = ?';
      params.push(usuario_id);
    }

    if (estatus) {
      query += ' AND c.estatus = ?';
      params.push(estatus);
    }

    if (startDate) {
      query += ' AND c.fecha_apertura >= ?';
      params.push(`${startDate} 00:00:00`);
    }

    if (endDate) {
      query += ' AND c.fecha_apertura <= ?';
      params.push(`${endDate} 23:59:59`);
    }

    query += ' ORDER BY c.id DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  }
};

module.exports = cashRegisterModel;
