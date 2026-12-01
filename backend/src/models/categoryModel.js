const pool = require('../config/database');

const categoryModel = {
  async findAll({ includeInactive = false } = {}) {
    let query = 'SELECT * FROM categorias';
    if (!includeInactive) {
      query += ' WHERE activo = TRUE';
    }
    query += ' ORDER BY orden ASC, nombre ASC';
    const [rows] = await pool.query(query);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM categorias WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findByName(nombre, excludeId = null) {
    let query = 'SELECT * FROM categorias WHERE nombre = ?';
    const params = [nombre];
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  },

  async create({ nombre, descripcion, color, icono, orden }) {
    const [result] = await pool.query(
      `INSERT INTO categorias (nombre, descripcion, color, icono, orden, activo) 
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [nombre, descripcion || null, color || '#e11d48', icono || 'Tag', orden || 0]
    );
    return this.findById(result.insertId);
  },

  async update(id, { nombre, descripcion, color, icono, orden, activo }) {
    await pool.query(
      `UPDATE categorias 
       SET nombre = COALESCE(?, nombre),
           descripcion = COALESCE(?, descripcion),
           color = COALESCE(?, color),
           icono = COALESCE(?, icono),
           orden = COALESCE(?, orden),
           activo = COALESCE(?, activo)
       WHERE id = ?`,
      [nombre, descripcion, color, icono, orden, activo, id]
    );
    return this.findById(id);
  },

  async toggleActive(id) {
    await pool.query('UPDATE categorias SET activo = NOT activo WHERE id = ?', [id]);
    return this.findById(id);
  },

  async countAssociatedProducts(id) {
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM productos WHERE categoria_id = ?', [id]);
    return rows[0].count;
  },

  async softDelete(id) {
    await pool.query('UPDATE categorias SET activo = FALSE WHERE id = ?', [id]);
    return true;
  }
};

module.exports = categoryModel;
