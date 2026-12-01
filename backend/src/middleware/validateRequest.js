const { validationResult } = require('express-validator');
const { ValidationError } = require('../utils/errors');

/**
 * Middleware: Process express-validator results.
 * Throws a ValidationError if any validation rules fail.
 * Must be placed AFTER validation chain rules in the route.
 */
function validate(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
      value: err.value,
    }));

    return next(new ValidationError('Datos inválidos', formattedErrors));
  }

  next();
}

module.exports = validate;
module.exports.validate = validate;
