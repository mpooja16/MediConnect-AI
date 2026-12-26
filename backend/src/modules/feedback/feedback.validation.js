const Joi = require('joi');

const submitFeedbackSchema = Joi.object({
  appointmentId: Joi.string().hex().length(24).required(),
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().max(1000).allow(''),
  isAnonymous: Joi.boolean().default(false),
});

module.exports = { submitFeedbackSchema };