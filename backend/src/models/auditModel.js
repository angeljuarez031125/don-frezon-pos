const { pool } = require('../config/database');

const auditModel = {
  /**
   * Insert an audit log entry.
   */
  async create({
    usuarioId,
    accion,
    modulo,
    registroId = null,
    descripcion = null,
    datosAnteriores = null,
    datosNuevos = null,
    ip = null,
    userAgent = null,
  }) {
    const [result] = await pool.execute(
      `INSERT INTO auditoria
        (usuario_id, accion, modulo, registro_id, descripcion,
         datos_anteriores, datos_nuevos, ip, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        usuarioId,
        accion,
        modulo,
        registroId,
        descripcion,
        datosAnteriores ? JSON.stringify(datosAnteriores) : null,
        datosNuevos ? JSON.stringify(datosNuevos) : null,
        ip,
        userAgent ? userAgent.substring(0, 500) : null,
      ]
    );
    return result.insertId;
  },

  /**
   * Query audit log with filters.
   */
  async findAll({ usuarioId, accion, modulo, fechaDesde, fechaHasta, limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT a.id, a.accion, a.modulo, a.registro_id, a.descripcion,
             a.datos_anteriores, a.datos_nuevos, a.ip, a.created_at,
             u.nombre AS usuario_nombre, u.email AS usuario_email
      FROM auditoria a
      LEFT JOIN usuarios u ON a.usuario_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (usuarioId) {
      query += ` AND a.usuario_id = ?`;
      params.push(usuarioId);
    }
    if (accion) {
      query += ` AND a.accion = ?`;
      params.push(accion);
    }
    if (modulo) {
      query += ` AND a.modulo = ?`;
      params.push(modulo);
    }
    if (fechaDesde) {
      query += ` AND a.created_at >= ?`;
      params.push(fechaDesde);
    }
    if (fechaHasta) {
      query += ` AND a.created_at <= ?`;
      params.push(fechaHasta);
    }

    // Count total for pagination
    const countQuery = query.replace(
      /SELECT .+? FROM/,
      'SELECT COUNT(*) AS total FROM'
    );
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0].total;

    query += ` ORDER BY a.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const [rows] = await pool.execute(query, params);
    return { data: rows, total, limit, offset };
  },
};

module.exports = auditModel;
