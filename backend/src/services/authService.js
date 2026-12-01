const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const userModel = require('../models/userModel');
const { AuthenticationError } = require('../utils/errors');

const SALT_ROUNDS = 12;

const authService = {
  /**
   * Authenticate user with email and password.
   * Returns access token, refresh token, and user info.
   */
  async login(email, password) {
    const user = await userModel.findByEmailWithPassword(email);

    if (!user) {
      throw new AuthenticationError('Credenciales inválidas');
    }

    if (!user.activo) {
      throw new AuthenticationError('Cuenta desactivada. Contacta al administrador');
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      throw new AuthenticationError('Credenciales inválidas');
    }

    // Generate tokens
    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);

    // Store refresh token in database
    await userModel.updateRefreshToken(user.id, refreshToken);

    // Update last login
    await userModel.updateLastLogin(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    };
  },

  /**
   * Refresh access token using a valid refresh token.
   */
  async refreshToken(refreshToken) {
    if (!refreshToken) {
      throw new AuthenticationError('Refresh token requerido');
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, env.jwt.refreshSecret);
    } catch (error) {
      throw new AuthenticationError('Refresh token inválido o expirado');
    }

    // Find user by refresh token (ensures token is still valid/not revoked)
    const user = await userModel.findByRefreshToken(refreshToken);
    if (!user || user.id !== decoded.id) {
      throw new AuthenticationError('Refresh token inválido');
    }

    if (!user.activo) {
      throw new AuthenticationError('Cuenta desactivada');
    }

    // Generate new tokens (rotation)
    const newAccessToken = this.generateAccessToken(user);
    const newRefreshToken = this.generateRefreshToken(user);

    // Update refresh token in database
    await userModel.updateRefreshToken(user.id, newRefreshToken);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
      },
    };
  },

  /**
   * Logout: clear refresh token from database.
   */
  async logout(userId) {
    await userModel.updateRefreshToken(userId, null);
  },

  /**
   * Generate a short-lived access token.
   */
  generateAccessToken(user) {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        rol: user.rol,
        rolId: user.rol_id,
      },
      env.jwt.secret,
      { expiresIn: env.jwt.expiresIn }
    );
  },

  /**
   * Generate a long-lived refresh token.
   */
  generateRefreshToken(user) {
    return jwt.sign(
      { id: user.id, type: 'refresh' },
      env.jwt.refreshSecret,
      { expiresIn: env.jwt.refreshExpiresIn }
    );
  },

  /**
   * Hash a password using bcrypt.
   */
  async hashPassword(password) {
    return bcrypt.hash(password, SALT_ROUNDS);
  },
};

module.exports = authService;
