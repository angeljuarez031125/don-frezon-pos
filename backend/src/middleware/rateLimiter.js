const rateLimit = require('express-rate-limit');
const env = require('../config/env');

/**
 * General rate limiter for all API endpoints.
 */
const generalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Demasiadas solicitudes, intenta de nuevo más tarde',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

/**
 * Strict rate limiter for login endpoint.
 * Prevents brute-force attacks.
 */
const loginLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: env.rateLimit.loginMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en un minuto',
    code: 'LOGIN_RATE_LIMIT',
  },
});

module.exports = { generalLimiter, loginLimiter };
