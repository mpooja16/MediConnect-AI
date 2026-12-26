const Joi = require('joi');

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  phone: Joi.string().pattern(/^\+?[0-9]{7,15}$/),
}).min(1); // at least one field must be present

module.exports = { updateProfileSchema };
