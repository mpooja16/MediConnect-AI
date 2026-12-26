const Joi = require('joi');

const updateSystemConfigSchema = Joi.object({
  maxActiveAppointmentsPerDoctorPatientPair: Joi.number().integer().min(1),
  cancellationWindowHours: Joi.number().min(0),
  appointmentReminderHoursBefore: Joi.number().min(1),
  maxLoginAttempts: Joi.number().integer().min(3),
  accountLockDurationMinutes: Joi.number().min(5),
  maintenanceMode: Joi.boolean(),
}).min(1);

const createAdminSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  phone: Joi.string().pattern(/^\+?[0-9]{7,15}$/).required(),
});

module.exports = { updateSystemConfigSchema, createAdminSchema };