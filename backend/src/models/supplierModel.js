const pool = require('../config/database');

const supplierModel = {
  async findAll({ includeInactive = false, search = '' } = {}) {
    let query = 'SELECT * FROM proveedores WHERE 1=1';
    const params = [];

    if (!includeInactive) {
      query += ' AND activo = TRUE';
    }

    if (search) {
      query += ' AND (nombre LIKE ? OR contacto LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY nombre ASC';
    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM proveedores WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create({ nombre, contacto, telefono, email, direccion }) {
    const [result] = await pool.query(
      `INSERT INTO proveedores (nombre, contacto, telefono, email, direccion, activo) 
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [nombre, contacto || null, telefono || null, email || null, direccion || null]
    );
    return this.findById(result.insertId);
  },

  async update(id, { nombre, contacto, telefono, email, direccion, activo }) {
    await pool.query(
      `UPDATE proveedores 
       SET nombre = COALESCE(?, nombre),
           contacto = COALESCE(?, contacto),
           telefono = COALESCE(?, telefono),
           email = COALESCE(?, email),
           direccion = COALESCE(?, direccion),
           activo = COALESCE(?, activo)
       WHERE id = ?`,
      [nombre, contacto, telefono, email, direccion, activo, id]
    );
    return this.findById(id);
  },

  async toggleActive(id) {
    await pool.query('UPDATE proveedores SET activo = NOT activo WHERE id = ?', [id]);
    return this.findById(id);
  }
};

module.exports = supplierModel;
