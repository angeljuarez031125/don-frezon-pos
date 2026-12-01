const { pool } = require('../config/database');

const customerModel = {
  async findAll({ search = '', limit = 50, offset = 0, includeInactive = false } = {}) {
    let query = 'SELECT * FROM clientes WHERE 1=1';
    const params = [];

    if (!includeInactive) {
      query += ' AND activo = 1';
    }

    if (search) {
      query += ' AND (nombre LIKE ? OR telefono LIKE ? OR email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY nombre ASC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM clientes WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async create({ nombre, telefono, email, notas }) {
    const [result] = await pool.query(
      `INSERT INTO clientes (nombre, telefono, email, notas, activo)
       VALUES (?, ?, ?, ?, 1)`,
      [nombre, telefono || null, email || null, notas || null]
    );
    return this.findById(result.insertId);
  },

  async update(id, { nombre, telefono, email, notas, activo }) {
    await pool.query(
      `UPDATE clientes 
       SET nombre = COALESCE(?, nombre),
           telefono = COALESCE(?, telefono),
           email = COALESCE(?, email),
           notas = COALESCE(?, notas),
           activo = COALESCE(?, activo)
       WHERE id = ?`,
      [
        nombre !== undefined ? nombre : null,
        telefono !== undefined ? telefono : null,
        email !== undefined ? email : null,
        notas !== undefined ? notas : null,
        activo !== undefined ? activo : null,
        id
      ]
    );
    return this.findById(id);
  },

  async delete(id) {
    // Soft delete
    await pool.query('UPDATE clientes SET activo = 0 WHERE id = ?', [id]);
    return true;
  }
};

module.exports = customerModel;
