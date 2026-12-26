const Joi = require('joi');

const updateDoctorProfileSchema = Joi.object({
  bio: Joi.string().max(1000),
  consultationFee: Joi.number().min(0),
  languages: Joi.array().items(Joi.string()),
  qualifications: Joi.array().items(
    Joi.object({
      degree: Joi.string().required(),
      institution: Joi.string(),
      year: Joi.number().min(1950).max(new Date().getFullYear()),
    })
  ),
}).min(1);

const workingHoursSchema = Joi.object({
  workingHours: Joi.array()
    .items(
      Joi.object({
        day: Joi.string().valid('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun').required(),
        startTime: Joi.string()
          .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
          .required(),
        endTime: Joi.string()
          .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
          .required(),
        slotDurationMinutes: Joi.number().valid(15, 20, 30, 45, 60).default(30),
      })
    )
    .min(1)
    .required(),
});

const blockedDateSchema = Joi.object({
  date: Joi.date().greater('now').required(),
  reason: Joi.string().max(200),
});

module.exports = { updateDoctorProfileSchema, workingHoursSchema, blockedDateSchema };
