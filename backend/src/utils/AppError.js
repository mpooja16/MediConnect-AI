class AppError extends Error {
  /**
   * @param {string} message - human-readable error message
   * @param {number} statusCode - HTTP status code
   * @param {string} [errorCode] - machine-readable code for frontend logic (e.g. 'DOUBLE_BOOKING')
   * @param {object} [details] - additional structured context (e.g. validation field errors)
   */
  constructor(message, statusCode, errorCode = undefined, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true; // distinguishes "expected" errors from real bugs

    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;