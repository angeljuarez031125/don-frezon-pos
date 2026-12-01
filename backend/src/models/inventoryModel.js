const { pool } = require('../config/database');

const inventoryModel = {
  /**
   * Find all inventory movements with filters and joins.
   */
  async findAllMovements({ insumoId = null, tipo = null, startDate = null, endDate = null, limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT 
        m.id,
        m.insumo_id,
        m.tipo,
        m.cantidad,
        m.stock_anterior,
        m.stock_nuevo,
        m.referencia_tipo,
        m.referencia_id,
        m.motivo,
        m.usuario_id,
        m.created_at,
        i.nombre as insumo_nombre,
        i.unidad_medida as insumo_unidad,
        u.nombre as usuario_nombre
      FROM movimientos_inventario m
      JOIN insumos i ON m.insumo_id = i.id
      JOIN usuarios u ON m.usuario_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (insumoId) {
      query += ' AND m.insumo_id = ?';
      params.push(insumoId);
    }

    if (tipo) {
      query += ' AND m.tipo = ?';
      params.push(tipo);
    }

    if (startDate) {
      query += ' AND m.created_at >= ?';
      params.push(`${startDate} 00:00:00`);
    }

    if (endDate) {
      query += ' AND m.created_at <= ?';
      params.push(`${endDate} 23:59:59`);
    }

    query += ' ORDER BY m.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  },

  /**
   * Register movement into movimientos_inventario.
   */
  async registerMovement({
    insumo_id,
    usuario_id,
    tipo,
    tipo_movimiento, // backwards compatibility
    cantidad,
    motivo,
    stock_anterior,
    stock_nuevo,
    referencia_tipo = null,
    referencia_id = null,
  }, connection = null) {
    const db = connection || pool;
    const finalTipo = tipo || tipo_movimiento || 'AJUSTE';
    const [result] = await db.query(
      `INSERT INTO movimientos_inventario 
       (insumo_id, usuario_id, tipo, cantidad, motivo, stock_anterior, stock_nuevo, referencia_tipo, referencia_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [insumo_id, usuario_id, finalTipo, cantidad, motivo || null, stock_anterior, stock_nuevo, referencia_tipo, referencia_id]
    );
    return result.insertId;
  }
};

module.exports = inventoryModel;
