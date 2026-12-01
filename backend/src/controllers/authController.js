const authService = require('../services/authService');
const userModel = require('../models/userModel');
const auditService = require('../services/auditService');

function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: process.env.COOKIE_SAME_SITE || (isProd ? 'none' : 'strict'),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/api/auth',
  };
}

const authController = {
  /**
   * POST /api/auth/login
   */
  async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);

      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', result.refreshToken, getRefreshCookieOptions());

      // Log audit
      await auditService.log(req, {
        accion: 'LOGIN',
        modulo: 'AUTH',
        registroId: result.user.id,
        descripcion: `Inicio de sesión: ${result.user.email}`,
      });
      // Attach user to req for audit (since it wasn't there before login)
      req.user = result.user;

      res.json({
        success: true,
        data: {
          accessToken: result.accessToken,
          user: result.user,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/refresh
   */
  async refresh(req, res, next) {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;
      const result = await authService.refreshToken(refreshToken);

      // Set new refresh token cookie
      res.cookie('refreshToken', result.refreshToken, getRefreshCookieOptions());

      res.json({
        success: true,
        data: {
          accessToken: result.accessToken,
          user: result.user,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/auth/logout
   */
  async logout(req, res, next) {
    try {
      await authService.logout(req.user.id);

      // Log audit
      await auditService.log(req, {
        accion: 'LOGOUT',
        modulo: 'AUTH',
        registroId: req.user.id,
        descripcion: `Cierre de sesión: ${req.user.email}`,
      });

      // Clear refresh token cookie
      const { maxAge, ...clearOptions } = getRefreshCookieOptions();
      res.clearCookie('refreshToken', clearOptions);

      res.json({
        success: true,
        message: 'Sesión cerrada correctamente',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/auth/profile
   */
  async getProfile(req, res, next) {
    try {
      const user = await userModel.findById(req.user.id);
      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  },
};

module.exports = authController;
