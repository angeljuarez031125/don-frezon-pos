const { pool } = require('../config/database');

const configModel = {
  async getAll() {
    const [rows] = await pool.query('SELECT * FROM configuracion ORDER BY clave ASC');
    // Transform into key-value map along with details
    const map = {};
    for (const r of rows) {
      let parsed = r.valor;
      if (r.tipo === 'BOOLEAN') parsed = r.valor === 'true';
      if (r.tipo === 'NUMBER') parsed = Number(r.valor);
      if (r.tipo === 'JSON') {
        try { parsed = JSON.parse(r.valor); } catch { parsed = r.valor; }
      }
      map[r.clave] = {
        value: parsed,
        raw: r.valor,
        descripcion: r.descripcion,
        tipo: r.tipo,
      };
    }
    return { map, list: rows };
  },

  async get(clave) {
    const [rows] = await pool.query('SELECT * FROM configuracion WHERE clave = ?', [clave]);
    if (rows.length === 0) return null;
    const r = rows[0];
    let parsed = r.valor;
    if (r.tipo === 'BOOLEAN') parsed = r.valor === 'true';
    if (r.tipo === 'NUMBER') parsed = Number(r.valor);
    if (r.tipo === 'JSON') {
      try { parsed = JSON.parse(r.valor); } catch { parsed = r.valor; }
    }
    return parsed;
  },

  async set(clave, valor) {
    const stringVal = typeof valor === 'object' ? JSON.stringify(valor) : String(valor);
    await pool.query(
      `UPDATE configuracion SET valor = ?, updated_at = CURRENT_TIMESTAMP WHERE clave = ?`,
      [stringVal, clave]
    );
    return this.get(clave);
  }
};

module.exports = configModel;
