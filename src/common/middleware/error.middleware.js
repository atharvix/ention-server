const { AppError, ValidationError } = require('../errors');
const { errorResponse } = require('../responses');
const logger = require('../../config/logger');
const config = require('../../config');

/**
 * Global error handling middleware
 * Must be registered last in the middleware chain
 */
const errorHandler = (err, req, res, _next) => {
  // Log the error
  const logPayload = {
    err: {
      name: err.name,
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
      stack: config.app.env !== 'production' ? err.stack : undefined,
    },
    req: {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userId: req.user?.id,
    },
  };

  if (err.statusCode >= 500) {
    logger.error(logPayload, 'Server error');
  } else {
    logger.warn(logPayload, 'Client error');
  }

  // Handle Prisma errors
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'field';
    return errorResponse(res, `A record with this ${field} already exists`, 409, 'DUPLICATE_ENTRY');
  }

  if (err.code === 'P2025') {
    return errorResponse(res, 'Record not found', 404, 'NOT_FOUND');
  }

  if (err.code === 'P2003') {
    return errorResponse(res, 'Referenced record not found', 400, 'FOREIGN_KEY_VIOLATION');
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, 'Invalid token', 401, 'INVALID_TOKEN');
  }

  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, 'Token expired', 401, 'TOKEN_EXPIRED');
  }

  // Handle ValidationError with errors array
  if (err instanceof ValidationError) {
    return res.status(422).json({
      success: false,
      message: err.message,
      code: err.code,
      errors: err.errors,
    });
  }

  // Handle operational errors
  if (err instanceof AppError) {
    return errorResponse(res, err.message, err.statusCode, err.code, err.data);
  }

  // Handle unknown errors in production (hide internal details)
  const statusCode = err.statusCode || 500;
  const message =
    config.app.env === 'production' && statusCode === 500
      ? 'An unexpected error occurred'
      : err.message || 'Internal Server Error';

  return errorResponse(res, message, statusCode, 'INTERNAL_ERROR');
};

/**
 * Handle 404 - route not found
 */
const notFoundHandler = (req, res) => {
  return errorResponse(res, `Route ${req.method} ${req.originalUrl} not found`, 404, 'ROUTE_NOT_FOUND');
};

module.exports = { errorHandler, notFoundHandler };
