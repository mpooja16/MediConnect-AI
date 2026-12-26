/**
 * Wraps an async Express route handler so any rejected promise
 * is automatically forwarded to next(), instead of requiring a
 * try/catch block in every single controller.
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = catchAsync;
