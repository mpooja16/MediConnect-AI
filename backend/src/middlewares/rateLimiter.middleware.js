const rateLimit = require('express-rate-limit');
const AppError = require('../utils/AppError');

/**
 * Factory so different routes can have different limits
 * (e.g. login stricter than general API browsing).
 */
module.exports = ({ windowMs, max, message } = {}) => {
  return rateLimit({
    windowMs: windowMs || 15 * 60 * 1000,
    max: max || 100,
    standardHeaders: true, // return rate limit info in RateLimit-* headers
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(
        new AppError(
          message || 'Too many requests. Please try again later.',
          429,
          'RATE_LIMIT_EXCEEDED'
        )
      );
    },
    // Skip rate limiting for whitelisted internal health checks
    skip: (req) => req.path === '/health',
  });
};
