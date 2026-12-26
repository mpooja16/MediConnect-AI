const Joi = require('joi');

const issuePrescriptionSchema = Joi.object({
  patient: Joi.string().hex().length(24).required(),
  emr: Joi.string().hex().length(24).allow(null),
  medications: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().required(),
        dosage: Joi.string().required(),
        frequency: Joi.string().required(),
        duration: Joi.string().required(),
        instructions: Joi.string().allow(''),
      })
    )
    .min(1)
    .required(),
  validUntil: Joi.date().greater('now'),
});

module.exports = { issuePrescriptionSchema };