const { pool } = require('../config/database');
const inventoryModel = require('./inventoryModel');

const purchaseModel = {
  /**
   * Find all purchases with optional filters.
   */
  async findAll({ startDate = null, endDate = null, proveedor = null, limit = 50, offset = 0 } = {}) {
    let query = `
      SELECT 
        c.*,
        u.nombre as usuario_nombre,
        (SELECT COUNT(*) FROM compra_detalle cd WHERE cd.compra_id = c.id) as total_items
      FROM compras c
      JOIN usuarios u ON c.usuario_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (proveedor) {
      query += ' AND c.proveedor LIKE ?';
      params.push(`%${proveedor}%`);
    }

    if (startDate) {
      query += ' AND c.fecha >= ?';
      params.push(startDate);
    }

    if (endDate) {
      query += ' AND c.fecha <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  },

  /**
   * Find purchase by ID with items.
   */
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        c.*,
        u.nombre as usuario_nombre
       FROM compras c
       JOIN usuarios u ON c.usuario_id = u.id
       WHERE c.id = ?`,
      [id]
    );

    if (!rows[0]) return null;

    const purchase = rows[0];

    const [details] = await pool.query(
      `SELECT 
        cd.*,
        i.nombre as insumo_nombre
       FROM compra_detalle cd
       JOIN insumos i ON cd.insumo_id = i.id
       WHERE cd.compra_id = ?`,
      [id]
    );

    purchase.detalles = details;
    return purchase;
  },

  /**
   * Generates a unique folio for a purchase: COM-YYYYMMDD-XXXX
   */
  async generateFolio(connection) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `COM-${dateStr}-`;
    const [rows] = await connection.query(
      'SELECT folio FROM compras WHERE folio LIKE ? ORDER BY id DESC LIMIT 1',
      [`${prefix}%`]
    );

    let nextNumber = 1;
    if (rows.length > 0 && rows[0].folio) {
      const parts = rows[0].folio.split('-');
      const lastSeq = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastSeq)) nextNumber = lastSeq + 1;
    }
    return `${prefix}${String(nextNumber).padStart(4, '0')}`;
  },

  /**
   * Registers a new purchase with transaction, updates stock and weighted average costs.
   */
  async createPurchase({ proveedor, usuario_id, notas, fecha, detalles }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const folio = await this.generateFolio(connection);
      const purchaseDate = fecha || new Date().toISOString().slice(0, 10);

      // Calculate total
      let totalPurchase = 0;
      for (const item of detalles) {
        const cant = Number(item.cantidad) || 0;
        const costoUnit = Number(item.costo_unitario) || 0;
        totalPurchase += (cant * costoUnit);
      }

      // Insert purchase header
      const [headerResult] = await connection.query(
        `INSERT INTO compras (folio, proveedor, usuario_id, total, notas, fecha) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [folio, proveedor || 'Proveedor General', usuario_id, totalPurchase.toFixed(2), notas || null, purchaseDate]
      );
      const compraId = headerResult.insertId;

      // Process each line item
      for (const item of detalles) {
        const cant = Number(item.cantidad);
        const costoUnit = Number(item.costo_unitario);
        const subtotal = cant * costoUnit;

        // Fetch current supply
        const [supRows] = await connection.query(
          'SELECT stock_actual, costo_promedio, unidad_medida FROM insumos WHERE id = ? FOR UPDATE',
          [item.insumo_id]
        );

        if (supRows.length === 0) {
          throw new Error(`Insumo con ID ${item.insumo_id} no encontrado`);
        }

        const unit = item.unidad_medida || supRows[0].unidad_medida;

        // Insert purchase detail
        await connection.query(
          `INSERT INTO compra_detalle (compra_id, insumo_id, cantidad, unidad_medida, costo_unitario, costo_total)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [compraId, item.insumo_id, cant, unit, costoUnit, subtotal.toFixed(2)]
        );

        const currentStock = Number(supRows[0].stock_actual);
        const currentCost = Number(supRows[0].costo_promedio);

        const newStock = currentStock + cant;
        let newAvgCost = currentCost;

        if (newStock > 0) {
          newAvgCost = ((currentStock * currentCost) + (cant * costoUnit)) / newStock;
        } else {
          newAvgCost = costoUnit;
        }

        // Update supply
        await connection.query(
          'UPDATE insumos SET stock_actual = ?, costo_promedio = ? WHERE id = ?',
          [newStock, newAvgCost.toFixed(4), item.insumo_id]
        );

        // Register inventory movement (ENTRADA)
        await inventoryModel.registerMovement(
          {
            insumo_id: item.insumo_id,
            usuario_id,
            tipo: 'ENTRADA',
            cantidad: cant,
            motivo: `Compra de insumos - Folio: ${folio}`,
            stock_anterior: currentStock,
            stock_nuevo: newStock,
            referencia_tipo: 'COMPRA',
            referencia_id: compraId,
          },
          connection
        );
      }

      await connection.commit();
      connection.release();

      return this.findById(compraId);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  }
};

module.exports = purchaseModel;
