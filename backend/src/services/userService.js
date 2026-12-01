const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');

const SALT_ROUNDS = 12;

const userService = {
  /**
   * Get all users with optional filters.
   */
  async getAll(filters = {}) {
    return userModel.findAll(filters);
  },

  /**
   * Get single user by ID.
   */
  async getById(id) {
    const user = await userModel.findById(id);
    if (!user) {
      throw new NotFoundError('Usuario');
    }
    return user;
  },

  /**
   * Create a new user.
   */
  async create({ nombre, email, password, rolId }) {
    // Check if email already exists
    const exists = await userModel.emailExists(email);
    if (exists) {
      throw new ConflictError('Ya existe un usuario con ese correo electrónico');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const id = await userModel.create({ nombre, email, passwordHash, rolId });
    return userModel.findById(id);
  },

  /**
   * Update an existing user.
   */
  async update(id, { nombre, email, rolId, activo }) {
    // Verify user exists
    const user = await userModel.findById(id);
    if (!user) {
      throw new NotFoundError('Usuario');
    }

    // Check email uniqueness if changed
    if (email && email !== user.email) {
      const exists = await userModel.emailExists(email, id);
      if (exists) {
        throw new ConflictError('Ya existe un usuario con ese correo electrónico');
      }
    }

    await userModel.update(id, { nombre, email, rolId, activo });
    return userModel.findById(id);
  },

  /**
   * Change user password.
   */
  async changePassword(id, newPassword) {
    const user = await userModel.findById(id);
    if (!user) {
      throw new NotFoundError('Usuario');
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await userModel.updatePassword(id, passwordHash);
  },

  /**
   * Toggle user active status.
   */
  async toggleActive(id) {
    const user = await userModel.findById(id);
    if (!user) {
      throw new NotFoundError('Usuario');
    }

    const newStatus = !user.activo;
    await userModel.update(id, { activo: newStatus });
    return { ...user, activo: newStatus };
  },

  /**
   * Get all available roles.
   */
  async getRoles() {
    return userModel.getRoles();
  },
};

module.exports = userService;
