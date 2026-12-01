const pool = require('../config/database');

const productModel = {
  async findAll({ includeInactive = false, search = '', categoriaId = null } = {}) {
    let query = `
      SELECT 
        p.*,
        c.nombre as categoria_nombre,
        c.color as categoria_color,
        (SELECT COUNT(*) FROM recetas r WHERE r.producto_id = p.id AND r.activo = TRUE) > 0 as tiene_receta
      FROM productos p
      JOIN categorias c ON p.categoria_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (!includeInactive) {
      query += ' AND p.activo = TRUE AND c.activo = TRUE';
    }

    if (search) {
      query += ' AND (p.nombre LIKE ? OR p.codigo LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    if (categoriaId) {
      query += ' AND p.categoria_id = ?';
      params.push(categoriaId);
    }

    query += ' ORDER BY c.orden ASC, p.nombre ASC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        p.*,
        c.nombre as categoria_nombre,
        c.color as categoria_color
       FROM productos p
       JOIN categorias c ON p.categoria_id = c.id
       WHERE p.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findByCode(codigo, excludeId = null) {
    if (!codigo) return null;
    let query = 'SELECT * FROM productos WHERE codigo = ?';
    const params = [codigo];
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  },

  async findByName(nombre, excludeId = null) {
    let query = 'SELECT * FROM productos WHERE nombre = ?';
    const params = [nombre];
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const [rows] = await pool.query(query, params);
    return rows[0] || null;
  },

  async create({ categoria_id, codigo, nombre, descripcion, precio_venta, costo_estimado = 0, imagen_url }) {
    const [result] = await pool.query(
      `INSERT INTO productos (categoria_id, codigo, nombre, descripcion, precio_venta, costo_estimado, imagen_url, activo) 
       VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [categoria_id, codigo || null, nombre, descripcion || null, precio_venta, costo_estimado, imagen_url || null]
    );
    return this.findById(result.insertId);
  },

  async update(id, { categoria_id, codigo, nombre, descripcion, precio_venta, costo_estimado, imagen_url, activo }) {
    await pool.query(
      `UPDATE productos 
       SET categoria_id = COALESCE(?, categoria_id),
           codigo = COALESCE(?, codigo),
           nombre = COALESCE(?, nombre),
           descripcion = COALESCE(?, descripcion),
           precio_venta = COALESCE(?, precio_venta),
           costo_estimado = COALESCE(?, costo_estimado),
           imagen_url = COALESCE(?, imagen_url),
           activo = COALESCE(?, activo)
       WHERE id = ?`,
      [categoria_id, codigo, nombre, descripcion, precio_venta, costo_estimado, imagen_url, activo, id]
    );
    return this.findById(id);
  },

  async updateEstimatedCost(id, costoEstimado) {
    await pool.query('UPDATE productos SET costo_estimado = ? WHERE id = ?', [costoEstimado, id]);
    return this.findById(id);
  },

  async toggleActive(id) {
    await pool.query('UPDATE productos SET activo = NOT activo WHERE id = ?', [id]);
    return this.findById(id);
  }
};

module.exports = productModel;
