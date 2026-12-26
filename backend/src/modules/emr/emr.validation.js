const Joi = require('joi');

const createEMRSchema = Joi.object({
  patient: Joi.string().hex().length(24).required(),
  appointment: Joi.string().hex().length(24).allow(null),
  chiefComplaint: Joi.string().required(),
  vitals: Joi.object({
    bloodPressure: Joi.string(),
    heartRate: Joi.number().min(0).max(300),
    temperature: Joi.number().min(30).max(45),
    respiratoryRate: Joi.number().min(0).max(100),
    oxygenSaturation: Joi.number().min(0).max(100),
    weight: Joi.number().min(0),
    height: Joi.number().min(0),
  }),
  diagnosis: Joi.array().items(
    Joi.object({
      condition: Joi.string().required(),
      icdCode: Joi.string(),
      notes: Joi.string(),
    })
  ),
  clinicalNotes: Joi.string().max(5000),
  followUpRequired: Joi.boolean(),
  followUpDate: Joi.date().greater('now'),
  isConfidential: Joi.boolean(),
});

const clinicalNotesSchema = Joi.object({
  clinicalNotes: Joi.string().max(5000).required(),
});

module.exports = { createEMRSchema, clinicalNotesSchema };