const { pool } = require('../config/database');

const reportModel = {
  /**
   * Quick KPIs for main dashboard.
   */
  async getDashboardStats() {
    // Today's sales
    const [todaySales] = await pool.query(
      `SELECT 
        COALESCE(SUM(total), 0) as total_ventas_hoy,
        COUNT(id) as numero_ventas_hoy,
        COALESCE(AVG(total), 0) as ticket_promedio_hoy
       FROM ventas 
       WHERE DATE(created_at) = CURDATE() AND estatus = 'COMPLETADA'`
    );

    // Yesterday's sales for comparison
    const [yesterdaySales] = await pool.query(
      `SELECT 
        COALESCE(SUM(total), 0) as total_ventas_ayer,
        COUNT(id) as numero_ventas_ayer
       FROM ventas 
       WHERE DATE(created_at) = SUBDATE(CURDATE(), 1) AND estatus = 'COMPLETADA'`
    );

    // Supplies below minimum stock
    const [lowSuppliesCount] = await pool.query(
      `SELECT COUNT(*) as insumos_bajos FROM insumos WHERE stock_actual <= stock_minimo AND activo = 1`
    );

    const [lowSuppliesList] = await pool.query(
      `SELECT id, nombre, unidad_medida, stock_actual, stock_minimo 
       FROM insumos 
       WHERE stock_actual <= stock_minimo AND activo = 1 
       ORDER BY (stock_actual - stock_minimo) ASC 
       LIMIT 5`
    );

    // Recent 5 sales
    const [recentSales] = await pool.query(
      `SELECT v.id, v.folio, v.total, v.estatus, v.created_at, u.nombre as usuario_nombre
       FROM ventas v
       JOIN usuarios u ON v.usuario_id = u.id
       ORDER BY v.created_at DESC
       LIMIT 5`
    );

    return {
      today: {
        total: Number(todaySales[0].total_ventas_hoy) || 0,
        count: Number(todaySales[0].numero_ventas_hoy) || 0,
        avgTicket: Number(todaySales[0].ticket_promedio_hoy) || 0,
      },
      yesterday: {
        total: Number(yesterdaySales[0].total_ventas_ayer) || 0,
        count: Number(yesterdaySales[0].numero_ventas_ayer) || 0,
      },
      lowSupplies: {
        count: Number(lowSuppliesCount[0].insumos_bajos) || 0,
        items: lowSuppliesList,
      },
      recentSales,
    };
  },

  /**
   * Detailed sales report for any date range with charts data.
   */
  async getSalesReport({ startDate = null, endDate = null } = {}) {
    let dateFilter = '';
    const params = [];

    if (startDate && endDate) {
      dateFilter = ' AND v.created_at BETWEEN ? AND ?';
      params.push(`${startDate} 00:00:00`, `${endDate} 23:59:59`);
    } else if (startDate) {
      dateFilter = ' AND v.created_at >= ?';
      params.push(`${startDate} 00:00:00`);
    } else if (endDate) {
      dateFilter = ' AND v.created_at <= ?';
      params.push(`${endDate} 23:59:59`);
    } else {
      // Default: Last 30 days
      dateFilter = ' AND v.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)';
    }

    // Overall metrics
    const [summary] = await pool.query(
      `SELECT 
        COUNT(v.id) as total_tickets,
        COALESCE(SUM(v.subtotal), 0) as subtotal_total,
        COALESCE(SUM(v.descuento), 0) as descuentos_total,
        COALESCE(SUM(v.total), 0) as ventas_total,
        COALESCE(AVG(v.total), 0) as ticket_promedio
       FROM ventas v
       WHERE v.estatus = 'COMPLETADA' ${dateFilter}`,
      params
    );

    // Sales by day
    const [byDay] = await pool.query(
      `SELECT 
        DATE(v.created_at) as fecha,
        COUNT(v.id) as tickets,
        COALESCE(SUM(v.total), 0) as total
       FROM ventas v
       WHERE v.estatus = 'COMPLETADA' ${dateFilter}
       GROUP BY DATE(v.created_at)
       ORDER BY DATE(v.created_at) ASC`,
      params
    );

    // Payment methods breakdown
    const [byPaymentMethod] = await pool.query(
      `SELECT 
        p.metodo_pago,
        COUNT(p.id) as transacciones,
        COALESCE(SUM(p.monto), 0) as monto
       FROM pagos p
       JOIN ventas v ON p.venta_id = v.id
       WHERE v.estatus = 'COMPLETADA' ${dateFilter}
       GROUP BY p.metodo_pago
       ORDER BY monto DESC`,
      params
    );

    // Top 10 selling products
    const [topProducts] = await pool.query(
      `SELECT 
        p.id,
        p.nombre,
        cat.nombre as categoria_nombre,
        SUM(vd.cantidad) as unidades_vendidas,
        SUM(vd.subtotal) as total_recaudado
       FROM venta_detalle vd
       JOIN ventas v ON vd.venta_id = v.id
       JOIN productos p ON vd.producto_id = p.id
       JOIN categorias cat ON p.categoria_id = cat.id
       WHERE v.estatus = 'COMPLETADA' ${dateFilter}
       GROUP BY p.id, p.nombre, cat.nombre
       ORDER BY unidades_vendidas DESC
       LIMIT 10`,
      params
    );

    // Sales by category
    const [byCategory] = await pool.query(
      `SELECT 
        cat.nombre as categoria,
        SUM(vd.cantidad) as unidades,
        COALESCE(SUM(vd.subtotal), 0) as total
       FROM venta_detalle vd
       JOIN ventas v ON vd.venta_id = v.id
       JOIN productos p ON vd.producto_id = p.id
       JOIN categorias cat ON p.categoria_id = cat.id
       WHERE v.estatus = 'COMPLETADA' ${dateFilter}
       GROUP BY cat.id, cat.nombre
       ORDER BY total DESC`,
      params
    );

    return {
      summary: summary[0] || {},
      byDay,
      byPaymentMethod,
      topProducts,
      byCategory,
    };
  }
};

module.exports = reportModel;
