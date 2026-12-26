const Joi = require('joi');

const createDepartmentSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  description: Joi.string().max(500),
  headDoctor: Joi.string().hex().length(24),
  icon: Joi.string(),
});

const updateDepartmentSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100),
  description: Joi.string().max(500),
  headDoctor: Joi.string().hex().length(24).allow(null),
  icon: Joi.string(),
}).min(1);

module.exports = { createDepartmentSchema, updateDepartmentSchema };