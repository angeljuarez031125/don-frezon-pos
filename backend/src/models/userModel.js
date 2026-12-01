const { pool } = require('../config/database');

const userModel = {
  /**
   * Find user by email (includes password hash for auth).
   * Only used internally by authService.
   */
  async findByEmailWithPassword(email) {
    const [rows] = await pool.execute(
      `SELECT u.id, u.nombre, u.email, u.password_hash, u.activo,
              u.rol_id, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON u.rol_id = r.id
       WHERE u.email = ?`,
      [email]
    );
    return rows[0] || null;
  },

  /**
   * Find user by ID (no password).
   */
  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT u.id, u.nombre, u.email, u.activo,
              u.rol_id, r.nombre AS rol,
              u.ultimo_login, u.created_at, u.updated_at
       FROM usuarios u
       JOIN roles r ON u.rol_id = r.id
       WHERE u.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  /**
   * Get all users (no passwords).
   */
  async findAll({ search, rolId, activo } = {}) {
    let query = `
      SELECT u.id, u.nombre, u.email, u.activo,
             u.rol_id, r.nombre AS rol,
             u.ultimo_login, u.created_at, u.updated_at
      FROM usuarios u
      JOIN roles r ON u.rol_id = r.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ` AND (u.nombre LIKE ? OR u.email LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    if (rolId) {
      query += ` AND u.rol_id = ?`;
      params.push(rolId);
    }

    if (activo !== undefined) {
      query += ` AND u.activo = ?`;
      params.push(activo ? 1 : 0);
    }

    query += ` ORDER BY u.created_at DESC`;

    const [rows] = await pool.execute(query, params);
    return rows;
  },

  /**
   * Create a new user.
   */
  async create({ nombre, email, passwordHash, rolId }) {
    const [result] = await pool.execute(
      `INSERT INTO usuarios (nombre, email, password_hash, rol_id)
       VALUES (?, ?, ?, ?)`,
      [nombre, email, passwordHash, rolId]
    );
    return result.insertId;
  },

  /**
   * Update user fields.
   */
  async update(id, { nombre, email, rolId, activo }) {
    const fields = [];
    const params = [];

    if (nombre !== undefined) {
      fields.push('nombre = ?');
      params.push(nombre);
    }
    if (email !== undefined) {
      fields.push('email = ?');
      params.push(email);
    }
    if (rolId !== undefined) {
      fields.push('rol_id = ?');
      params.push(rolId);
    }
    if (activo !== undefined) {
      fields.push('activo = ?');
      params.push(activo ? 1 : 0);
    }

    if (fields.length === 0) return false;

    params.push(id);
    const [result] = await pool.execute(
      `UPDATE usuarios SET ${fields.join(', ')} WHERE id = ?`,
      params
    );
    return result.affectedRows > 0;
  },

  /**
   * Update password hash.
   */
  async updatePassword(id, passwordHash) {
    const [result] = await pool.execute(
      `UPDATE usuarios SET password_hash = ? WHERE id = ?`,
      [passwordHash, id]
    );
    return result.affectedRows > 0;
  },

  /**
   * Update last login timestamp.
   */
  async updateLastLogin(id) {
    await pool.execute(
      `UPDATE usuarios SET ultimo_login = CURRENT_TIMESTAMP WHERE id = ?`,
      [id]
    );
  },

  /**
   * Store refresh token.
   */
  async updateRefreshToken(id, refreshToken) {
    await pool.execute(
      `UPDATE usuarios SET refresh_token = ? WHERE id = ?`,
      [refreshToken, id]
    );
  },

  /**
   * Find user by refresh token.
   */
  async findByRefreshToken(refreshToken) {
    const [rows] = await pool.execute(
      `SELECT u.id, u.nombre, u.email, u.activo,
              u.rol_id, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON u.rol_id = r.id
       WHERE u.refresh_token = ?`,
      [refreshToken]
    );
    return rows[0] || null;
  },

  /**
   * Get all roles.
   */
  async getRoles() {
    const [rows] = await pool.execute(
      `SELECT id, nombre, descripcion FROM roles WHERE activo = 1 ORDER BY id`
    );
    return rows;
  },

  /**
   * Check if email already exists (optionally excluding a user ID).
   */
  async emailExists(email, excludeId = null) {
    let query = `SELECT id FROM usuarios WHERE email = ?`;
    const params = [email];

    if (excludeId) {
      query += ` AND id != ?`;
      params.push(excludeId);
    }

    const [rows] = await pool.execute(query, params);
    return rows.length > 0;
  },
};

module.exports = userModel;
