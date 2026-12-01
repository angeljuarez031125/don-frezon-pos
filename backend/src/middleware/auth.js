const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AuthenticationError, ForbiddenError } = require('../utils/errors');

/**
 * Middleware: Verify JWT access token.
 * Attaches decoded user info to req.user
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Token de acceso requerido'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      nombre: decoded.nombre,
      rol: decoded.rol,
      rolId: decoded.rolId,
    };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AuthenticationError('Token expirado'));
    }
    return next(new AuthenticationError('Token inválido'));
  }
}

/**
 * Middleware factory: Restrict access to specific roles.
 * Must be used AFTER authenticateToken.
 *
 * @param  {...string} roles - Allowed role names (e.g., 'ADMIN', 'ENCARGADO')
 * @returns {Function} Express middleware
 *
 * Usage: requireRole('ADMIN', 'ENCARGADO')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AuthenticationError('No autenticado'));
    }

    if (!roles.includes(req.user.rol)) {
      return next(
        new ForbiddenError(
          `Se requiere rol: ${roles.join(' o ')}. Tu rol actual: ${req.user.rol}`
        )
      );
    }

    next();
  };
}

module.exports = { authenticateToken, requireRole };
