const logger = require('../utils/logger');

/**
 * Global error handler middleware.
 * Standardizes all error responses.
 * Hides stack traces in production.
 */
function errorHandler(err, req, res, _next) {
  // Default values
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'No fue posible completar la operación';

  // Log the error
  if (statusCode >= 500) {
    logger.error('Server error:', {
      message: err.message,
      code,
      stack: err.stack,
      path: req.path,
      method: req.method,
    });
  } else {
    logger.warn('Client error:', {
      message: err.message,
      code,
      path: req.path,
      method: req.method,
    });
  }

  // MySQL duplicate entry error
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    code = 'DUPLICATE_ENTRY';
    message = 'Ya existe un registro con esos datos';
  }

  // MySQL foreign key error
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    code = 'INVALID_REFERENCE';
    message = 'Referencia inválida: el registro relacionado no existe';
  }

  // Build response
  const response = {
    success: false,
    message,
    code,
  };

  // Include validation errors if present
  if (err.errors && Array.isArray(err.errors)) {
    response.errors = err.errors;
  }

  // Include insufficient stock details if present
  if (err.details && Array.isArray(err.details)) {
    response.details = err.details;
  }

  // Include stack trace only in development
  if (process.env.NODE_ENV === 'development' && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

module.exports = errorHandler;
