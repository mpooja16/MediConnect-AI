const AppError = require('../utils/AppError');
const logger = require('../config/logger');
const { isProd } = require('../config/env');

// ── Translate known Mongoose/JWT errors into AppError instances ──
const handleCastErrorDB = (err) =>
  new AppError(`Invalid ${err.path}: ${err.value}`, 400, 'INVALID_ID');

const handleDuplicateFieldsDB = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return new AppError(
    `${field} '${value}' is already in use`,
    409,
    'DUPLICATE_FIELD',
    { field }
  );
};

const handleValidationErrorDB = (err) => {
  const errors = Object.values(err.errors).map((el) => ({
    field: el.path,
    message: el.message,
  }));
  return new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors);
};

const handleJWTError = () =>
  new AppError('Invalid authentication token. Please log in again.', 401, 'INVALID_TOKEN');

const handleJWTExpiredError = () =>
  new AppError('Your session has expired. Please log in again.', 401, 'TOKEN_EXPIRED');

// ── Dev: send full detail. Prod: hide internals for non-operational errors ──
const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    success: false,
    status: err.status,
    message: err.message,
    errorCode: err.errorCode,
    details: err.details,
    stack: err.stack,
    error: err,
  });
};

const sendErrorProd = (err, res) => {
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errorCode: err.errorCode,
      ...(err.details && { details: err.details }),
    });
  }

  // Unexpected/programming error: never leak internals to the client
  logger.error('UNEXPECTED ERROR 💥', { error: err });
  return res.status(500).json({
    success: false,
    message: 'Something went wrong. Please try again later.',
  });
};

module.exports = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  logger.error(
    `${req.method} ${req.originalUrl} → ${err.statusCode}: ${err.message}`
  );

  if (!isProd) {
    return sendErrorDev(err, res);
  }

  // Normalize known third-party error types into AppError before responding
  let error = Object.assign(Object.create(Object.getPrototypeOf(err)), err);
  error.message = err.message;

  if (err.name === 'CastError') error = handleCastErrorDB(err);
  if (err.code === 11000) error = handleDuplicateFieldsDB(err);
  if (err.name === 'ValidationError') error = handleValidationErrorDB(err);
  if (err.name === 'JsonWebTokenError') error = handleJWTError();
  if (err.name === 'TokenExpiredError') error = handleJWTExpiredError();

  sendErrorProd(error, res);
};