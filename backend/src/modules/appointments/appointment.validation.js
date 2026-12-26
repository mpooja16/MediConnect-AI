const Joi = require('joi');

const bookAppointmentSchema = Joi.object({
  doctorId: Joi.string().hex().length(24).required(),
  departmentId: Joi.string().hex().length(24).required(),
  appointmentDate: Joi.date().greater('now').required(),
  startTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  endTime: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required(),
  reasonForVisit: Joi.string().min(5).max(500).required(),
  type: Joi.string().valid('in_person', 'video_call', 'phone_call').default('in_person'),
});

const cancelAppointmentSchema = Joi.object({
  reason: Joi.string().max(300).required(),
});

module.exports = { bookAppointmentSchema, cancelAppointmentSchema };

module.exports = router;
