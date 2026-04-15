const { validationResult } = require('express-validator');
const { ValidationError } = require('../errors');

/**
 * Run express-validator result and throw ValidationError if any issues
 */
const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value,
    }));
    return next(new ValidationError('Validation failed', formattedErrors));
  }
  next();
};

module.exports = { validate };
