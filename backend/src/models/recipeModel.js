const pool = require('../config/database');

const recipeModel = {
  async findAll({ search = '' } = {}) {
    let query = `
      SELECT 
        r.*,
        p.nombre as producto_nombre,
        p.precio_venta as producto_precio,
        p.costo_estimado as producto_costo_estimado,
        c.nombre as categoria_nombre,
        (SELECT COUNT(*) FROM receta_detalle rd WHERE rd.receta_id = r.id) as total_ingredientes
      FROM recetas r
      JOIN productos p ON r.producto_id = p.id
      JOIN categorias c ON p.categoria_id = c.id
      WHERE r.activo = TRUE
    `;
    const params = [];

    if (search) {
      query += ' AND (p.nombre LIKE ? OR r.nombre LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY p.nombre ASC';

    const [rows] = await pool.query(query, params);
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        r.*,
        p.nombre as producto_nombre,
        p.precio_venta as producto_precio,
        p.costo_estimado as producto_costo_estimado,
        c.nombre as categoria_nombre
       FROM recetas r
       JOIN productos p ON r.producto_id = p.id
       JOIN categorias c ON p.categoria_id = c.id
       WHERE r.id = ?`,
      [id]
    );

    if (!rows[0]) return null;

    const recipe = rows[0];

    // Fetch details with supply info
    const [details] = await pool.query(
      `SELECT 
        rd.*,
        i.nombre as insumo_nombre,
        i.unidad_medida as insumo_unidad_base,
        i.costo_promedio as insumo_costo_promedio,
        i.stock_actual as insumo_stock_actual
       FROM receta_detalle rd
       JOIN insumos i ON rd.insumo_id = i.id
       WHERE rd.receta_id = ?`,
      [id]
    );

    recipe.ingredientes = details;
    return recipe;
  },

  async findByProductId(productId) {
    const [rows] = await pool.query(
      'SELECT * FROM recetas WHERE producto_id = ? AND activo = TRUE',
      [productId]
    );
    if (!rows[0]) return null;
    return this.findById(rows[0].id);
  },

  async saveRecipe(productId, { nombre, instrucciones, ingredientes }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Check if recipe already exists for this product
      const [existing] = await connection.query(
        'SELECT id FROM recetas WHERE producto_id = ?',
        [productId]
      );

      let recipeId;

      if (existing.length > 0) {
        recipeId = existing[0].id;
        await connection.query(
          'UPDATE recetas SET nombre = ?, instrucciones = ?, activo = TRUE WHERE id = ?',
          [nombre, instrucciones || null, recipeId]
        );
        // Delete old details
        await connection.query('DELETE FROM receta_detalle WHERE receta_id = ?', [recipeId]);
      } else {
        const [result] = await connection.query(
          'INSERT INTO recetas (producto_id, nombre, instrucciones, activo) VALUES (?, ?, ?, TRUE)',
          [productId, nombre, instrucciones || null]
        );
        recipeId = result.insertId;
      }

      // Insert ingredients
      for (const item of ingredientes) {
        await connection.query(
          `INSERT INTO receta_detalle (receta_id, insumo_id, cantidad, unidad_medida) 
           VALUES (?, ?, ?, ?)`,
          [recipeId, item.insumo_id, item.cantidad, item.unidad_medida]
        );
      }

      await connection.commit();
      connection.release();

      return this.findById(recipeId);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  },

  async deleteRecipe(id) {
    await pool.query('UPDATE recetas SET activo = FALSE WHERE id = ?', [id]);
    return true;
  }
};

module.exports = recipeModel;
