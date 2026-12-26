const AppError = require('../utils/AppError');

/**
 * Generic Joi schema validator — usable for any route.
 * Usage: router.post('/x', validate(someJoiSchema), controller)
 */
module.exports = (schema, source = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      stripUnknown: true, // strip fields not in schema (prevents mass-assignment)
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return next(new AppError('Validation failed', 400, 'VALIDATION_ERROR', details));
    }

    req[source] = value; // replace with sanitized/coerced value
    next();
  };
};
