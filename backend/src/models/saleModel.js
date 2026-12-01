const { pool } = require('../config/database');
const { convertQuantity } = require('../utils/unitConverter');
const inventoryModel = require('./inventoryModel');

const saleModel = {
  /**
   * Generate sequential folio: DF-YYYYMMDD-XXXX
   */
  async generateFolio(connection) {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    
    // Check config for folio prefix
    const [cfgRows] = await connection.query(
      "SELECT valor FROM configuracion WHERE clave = 'folio_prefijo' LIMIT 1"
    );
    const prefixKey = (cfgRows.length > 0 && cfgRows[0].valor) ? cfgRows[0].valor : 'DF';
    const prefix = `${prefixKey}-${dateStr}-`;

    const [rows] = await connection.query(
      'SELECT folio FROM ventas WHERE folio LIKE ? ORDER BY id DESC LIMIT 1',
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
   * Find all sales with filters.
   */
  async findAll({
    startDate = null,
    endDate = null,
    usuario_id = null,
    caja_id = null,
    cliente_id = null,
    estatus = null,
    folio = null,
    limit = 50,
    offset = 0,
  } = {}) {
    let query = `
      SELECT 
        v.*,
        u.nombre as usuario_nombre,
        c.nombre as cliente_nombre,
        c.telefono as cliente_telefono,
        (SELECT COUNT(*) FROM venta_detalle vd WHERE vd.venta_id = v.id) as total_items,
        (SELECT GROUP_CONCAT(DISTINCT p.metodo_pago SEPARATOR ', ') FROM pagos p WHERE p.venta_id = v.id) as metodos_pago
      FROM ventas v
      JOIN usuarios u ON v.usuario_id = u.id
      LEFT JOIN clientes c ON v.cliente_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (folio) {
      query += ' AND v.folio LIKE ?';
      params.push(`%${folio}%`);
    }

    if (estatus) {
      query += ' AND v.estatus = ?';
      params.push(estatus);
    }

    if (usuario_id) {
      query += ' AND v.usuario_id = ?';
      params.push(usuario_id);
    }

    if (caja_id) {
      query += ' AND v.caja_id = ?';
      params.push(caja_id);
    }

    if (cliente_id) {
      query += ' AND v.cliente_id = ?';
      params.push(cliente_id);
    }

    if (startDate) {
      query += ' AND v.created_at >= ?';
      params.push(`${startDate} 00:00:00`);
    }

    if (endDate) {
      query += ' AND v.created_at <= ?';
      params.push(`${endDate} 23:59:59`);
    }

    query += ' ORDER BY v.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.query(query, params);
    return rows;
  },

  /**
   * Find single sale with complete details and payments.
   */
  async findById(id) {
    const [rows] = await pool.query(
      `SELECT 
        v.*,
        u.nombre as usuario_nombre,
        u.email as usuario_email,
        c.nombre as cliente_nombre,
        c.telefono as cliente_telefono,
        c.email as cliente_email,
        uc.nombre as cancelado_por_nombre
       FROM ventas v
       JOIN usuarios u ON v.usuario_id = u.id
       LEFT JOIN clientes c ON v.cliente_id = c.id
       LEFT JOIN usuarios uc ON v.cancelado_por = uc.id
       WHERE v.id = ?`,
      [id]
    );

    if (!rows[0]) return null;
    const sale = rows[0];

    // Details (items)
    const [details] = await pool.query(
      `SELECT 
        vd.*,
        p.nombre as producto_nombre,
        p.imagen_url as producto_imagen,
        cat.nombre as categoria_nombre
       FROM venta_detalle vd
       JOIN productos p ON vd.producto_id = p.id
       JOIN categorias cat ON p.categoria_id = cat.id
       WHERE vd.venta_id = ?`,
      [id]
    );
    sale.items = details;

    // Payments
    const [payments] = await pool.query(
      'SELECT * FROM pagos WHERE venta_id = ?',
      [id]
    );
    sale.pagos = payments;

    return sale;
  },

  /**
   * Find sale by idempotency key.
   */
  async findByIdempotencyKey(key) {
    if (!key) return null;
    const [rows] = await pool.query('SELECT id FROM ventas WHERE idempotency_key = ?', [key]);
    if (rows.length === 0) return null;
    return this.findById(rows[0].id);
  },

  /**
   * Create a complete sale with atomic stock deduction and cash movements.
   */
  async createSale({
    usuario_id,
    cliente_id = null,
    caja_id = null,
    items,
    pagos,
    descuento = 0,
    notas = null,
    idempotency_key = null,
  }) {
    if (idempotency_key) {
      const existing = await this.findByIdempotencyKey(idempotency_key);
      if (existing) return existing;
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Check config for allowing negative inventory
      const [cfgRows] = await connection.query(
        "SELECT valor FROM configuracion WHERE clave = 'permitir_inventario_negativo' LIMIT 1"
      );
      const allowNegativeStock = (cfgRows.length > 0 && cfgRows[0].valor === 'true');

      // Verify active caja if caja_id provided
      if (caja_id) {
        const [cajaRows] = await connection.query(
          "SELECT id, estatus FROM cajas WHERE id = ? FOR UPDATE",
          [caja_id]
        );
        if (cajaRows.length === 0 || cajaRows[0].estatus !== 'ABIERTA') {
          throw new Error('La caja especificada no existe o no está abierta');
        }
      }

      // Calculate totals
      let calculatedSubtotal = 0;
      for (const item of items) {
        const cant = Number(item.cantidad) || 1;
        const precio = Number(item.precio_unitario);
        calculatedSubtotal += (cant * precio);
      }

      const desc = Number(descuento) || 0;
      const totalSale = Math.max(0, calculatedSubtotal - desc);

      // Validate payments sum
      let totalPagado = 0;
      for (const pago of pagos) {
        totalPagado += Number(pago.monto) || 0;
      }

      // Folio
      const folio = await this.generateFolio(connection);

      // Insert venta header
      const [ventaRes] = await connection.query(
        `INSERT INTO ventas 
          (folio, usuario_id, cliente_id, caja_id, subtotal, descuento, total, estatus, idempotency_key, notas)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'COMPLETADA', ?, ?)`,
        [
          folio,
          usuario_id,
          cliente_id || null,
          caja_id || null,
          calculatedSubtotal.toFixed(2),
          desc.toFixed(2),
          totalSale.toFixed(2),
          idempotency_key || null,
          notas || null,
        ]
      );
      const ventaId = ventaRes.insertId;

      // Process items and recipe ingredient consumption
      for (const item of items) {
        const cant = Number(item.cantidad) || 1;
        const precio = Number(item.precio_unitario);
        const subtotal = cant * precio;

        // Insert item detail
        await connection.query(
          `INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [ventaId, item.producto_id, cant, precio.toFixed(2), subtotal.toFixed(2)]
        );

        // Fetch recipe components
        const [recipeRows] = await connection.query(
          `SELECT rd.*, i.nombre as insumo_nombre, i.unidad_medida as insumo_unidad, i.stock_actual
           FROM receta_detalle rd
           JOIN insumos i ON rd.insumo_id = i.id
           WHERE rd.producto_id = ?`,
          [item.producto_id]
        );

        for (const ing of recipeRows) {
          // Convert recipe quantity to supply storage unit
          const singleQtyInSupplyUnit = convertQuantity(
            ing.cantidad,
            ing.unidad_medida,
            ing.insumo_unidad
          );
          const totalIngredientNeeded = singleQtyInSupplyUnit * cant;

          // Lock supply row
          const [supLock] = await connection.query(
            'SELECT stock_actual FROM insumos WHERE id = ? FOR UPDATE',
            [ing.insumo_id]
          );

          if (supLock.length > 0) {
            const currentStock = Number(supLock[0].stock_actual);
            const newStock = currentStock - totalIngredientNeeded;

            if (newStock < 0 && !allowNegativeStock) {
              throw new Error(
                `Stock insuficiente de "${ing.insumo_nombre}". Disponible: ${currentStock.toFixed(2)} ${ing.insumo_unidad}, Requerido: ${totalIngredientNeeded.toFixed(2)} ${ing.insumo_unidad}`
              );
            }

            // Update supply stock
            await connection.query(
              'UPDATE insumos SET stock_actual = ? WHERE id = ?',
              [newStock.toFixed(4), ing.insumo_id]
            );

            // Register movement in inventory
            await inventoryModel.registerMovement(
              {
                insumo_id: ing.insumo_id,
                usuario_id,
                tipo: 'CONSUMO_VENTA',
                cantidad: totalIngredientNeeded,
                motivo: `Consumo por venta - Folio: ${folio}`,
                stock_anterior: currentStock,
                stock_nuevo: newStock,
                referencia_tipo: 'VENTA',
                referencia_id: ventaId,
              },
              connection
            );
          }
        }
      }

      // Process payments
      for (const pago of pagos) {
        const monto = Number(pago.monto) || 0;
        const recibido = pago.monto_recibido ? Number(pago.monto_recibido) : null;
        const cambio = pago.cambio ? Number(pago.cambio) : null;

        await connection.query(
          `INSERT INTO pagos (venta_id, metodo_pago, monto, monto_recibido, cambio, referencia)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            ventaId,
            pago.metodo_pago,
            monto.toFixed(2),
            recibido ? recibido.toFixed(2) : null,
            cambio ? cambio.toFixed(2) : null,
            pago.referencia || null,
          ]
        );

        // If registered under a cash register session, record in movimientos_caja
        if (caja_id) {
          await connection.query(
            `INSERT INTO movimientos_caja (caja_id, venta_id, tipo, metodo_pago, monto, descripcion)
             VALUES (?, ?, 'VENTA', ?, ?, ?)`,
            [caja_id, ventaId, pago.metodo_pago, monto.toFixed(2), `Venta Folio ${folio}`]
          );
        }
      }

      await connection.commit();
      connection.release();

      return this.findById(ventaId);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  },

  /**
   * Cancel an existing sale and automatically reverse inventory and cash movements.
   */
  async cancelSale(id, { motivo_cancelacion, cancelado_por }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [saleRows] = await connection.query(
        'SELECT * FROM ventas WHERE id = ? FOR UPDATE',
        [id]
      );

      if (saleRows.length === 0) {
        throw new Error('Venta no encontrada');
      }

      const sale = saleRows[0];
      if (sale.estatus === 'CANCELADA') {
        throw new Error('La venta ya fue cancelada previamente');
      }

      // Update sale status
      await connection.query(
        `UPDATE ventas 
         SET estatus = 'CANCELADA',
             motivo_cancelacion = ?,
             cancelado_por = ?,
             fecha_cancelacion = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [motivo_cancelacion || 'Cancelación de venta', cancelado_por, id]
      );

      // Fetch sale items to restore ingredients
      const [items] = await connection.query(
        'SELECT * FROM venta_detalle WHERE venta_id = ?',
        [id]
      );

      for (const item of items) {
        const [recipeRows] = await connection.query(
          `SELECT rd.*, i.nombre as insumo_nombre, i.unidad_medida as insumo_unidad, i.stock_actual
           FROM receta_detalle rd
           JOIN insumos i ON rd.insumo_id = i.id
           WHERE rd.producto_id = ?`,
          [item.producto_id]
        );

        for (const ing of recipeRows) {
          const singleQtyInSupplyUnit = convertQuantity(
            ing.cantidad,
            ing.unidad_medida,
            ing.insumo_unidad
          );
          const totalIngredientNeeded = singleQtyInSupplyUnit * item.cantidad;

          const [supLock] = await connection.query(
            'SELECT stock_actual FROM insumos WHERE id = ? FOR UPDATE',
            [ing.insumo_id]
          );

          if (supLock.length > 0) {
            const currentStock = Number(supLock[0].stock_actual);
            const newStock = currentStock + totalIngredientNeeded;

            await connection.query(
              'UPDATE insumos SET stock_actual = ? WHERE id = ?',
              [newStock.toFixed(4), ing.insumo_id]
            );

            // Movement in inventory (DEVOLUCION)
            await inventoryModel.registerMovement(
              {
                insumo_id: ing.insumo_id,
                usuario_id: cancelado_por,
                tipo: 'DEVOLUCION',
                cantidad: totalIngredientNeeded,
                motivo: `Reverso por cancelación de venta - Folio: ${sale.folio}`,
                stock_anterior: currentStock,
                stock_nuevo: newStock,
                referencia_tipo: 'VENTA',
                referencia_id: id,
              },
              connection
            );
          }
        }
      }

      // Reverse cash register movement if cash was involved
      if (sale.caja_id) {
        const [pagos] = await connection.query(
          'SELECT * FROM pagos WHERE venta_id = ?',
          [id]
        );
        for (const pago of pagos) {
          await connection.query(
            `INSERT INTO movimientos_caja (caja_id, venta_id, tipo, metodo_pago, monto, descripcion)
             VALUES (?, ?, 'RETIRO', ?, ?, ?)`,
            [sale.caja_id, id, pago.metodo_pago, Number(pago.monto).toFixed(2), `Cancelación Venta Folio ${sale.folio}`]
          );
        }
      }

      await connection.commit();
      connection.release();

      return this.findById(id);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  }
};

module.exports = saleModel;
