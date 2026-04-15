const rateLimit = require('express-rate-limit');
const config = require('../../config');
const { errorResponse } = require('../responses');

/**
 * General API rate limiter
 */
const apiLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return errorResponse(res, 'Too many requests, please try again later', 429, 'RATE_LIMIT_EXCEEDED');
  },
});

/**
 * Strict rate limiter for auth endpoints
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: config.rateLimit.authMax,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.ip,
  handler: (req, res) => {
    return errorResponse(
      res,
      'Too many authentication attempts, please try again after 15 minutes',
      429,
      'AUTH_RATE_LIMIT_EXCEEDED',
    );
  },
});

/**
 * OTP rate limiter
 */
const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return errorResponse(res, 'Too many OTP requests, please try again after 1 hour', 429, 'OTP_RATE_LIMIT_EXCEEDED');
  },
});

module.exports = { apiLimiter, authLimiter, otpLimiter };
