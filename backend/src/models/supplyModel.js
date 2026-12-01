const pool = require('../config/database');

const supplyModel = {
  async findAll({ includeInactive = false, search = '', lowStockOnly = false } = {}) {
    let query = `
      SELECT 
        i.*,
        CASE WHEN i.stock_actual <= i.stock_minimo THEN TRUE ELSE FALSE END as alerta_stock_bajo
      FROM insumos i
      WHERE 1=1
    `;
    const params = [];

    if (!includeInactive) {
      query += ' AND i.activo = TRUE';
    }

    if (search) {
      query += ' AND (i.nombre LIKE ? OR i.codigo LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (lowStockOnly) {
      query += ' AND i.stock_actual <= i.stock_minimo';
    }

    query += ' ORDER BY i.nombre ASC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT i.*, 
              CASE WHEN i.stock_actual <= i.stock_minimo THEN TRUE ELSE FALSE END as alerta_stock_bajo
       FROM insumos i 
       WHERE i.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findByCode(codigo, excludeId = null) {
    if (!codigo) return null;
    let query = 'SELECT * FROM insumos WHERE codigo = ?';
    const params = [codigo];
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  },

  async findByName(nombre, excludeId = null) {
    let query = 'SELECT * FROM insumos WHERE nombre = ?';
    const params = [nombre];
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  },

  async create({ nombre, codigo, descripcion, unidad_medida, stock_actual = 0, stock_minimo = 0, costo_promedio = 0 }) {
    const [result] = await pool.query(
      `INSERT INTO insumos (nombre, codigo, descripcion, unidad_medida, stock_actual, stock_minimo, costo_promedio, activo) 
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [nombre, codigo || null, descripcion || null, unidad_medida, stock_actual, stock_minimo, costo_promedio]
    );
    return this.findById(result.insertId);
  },

  async update(id, { nombre, codigo, descripcion, unidad_medida, stock_minimo, costo_promedio, activo }) {
    await pool.query(
      `UPDATE insumos 
       SET nombre = COALESCE(?, nombre),
           codigo = COALESCE(?, codigo),
           descripcion = COALESCE(?, descripcion),
           unidad_medida = COALESCE(?, unidad_medida),
           stock_minimo = COALESCE(?, stock_minimo),
           costo_promedio = COALESCE(?, costo_promedio),
           activo = COALESCE(?, activo)
       WHERE id = ?`,
      [nombre, codigo, descripcion, unidad_medida, stock_minimo, costo_promedio, activo, id]
    );
    return this.findById(id);
  },

  async updateStock(id, cantidadCambio, connection = null) {
    const db = connection || pool;
    await db.query(
      'UPDATE insumos SET stock_actual = stock_actual + ? WHERE id = ?',
      [cantidadCambio, id]
    );
    return this.findById(id);
  },

  async toggleActive(id) {
    await pool.query('UPDATE insumos SET activo = NOT activo WHERE id = ?', [id]);
    return this.findById(id);
  },

  async getLowStockSupplies() {
    const [rows] = await pool.query(
      `SELECT * FROM insumos WHERE activo = TRUE AND stock_actual <= stock_minimo ORDER BY nombre ASC`
    );
    return rows;
  }
};

module.exports = supplyModel;
