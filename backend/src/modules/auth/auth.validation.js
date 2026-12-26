const Joi = require('joi');

const passwordComplexity = Joi.string()
  .min(8)
  .max(128)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).+$/)
  .required()
  .messages({
    'string.pattern.base':
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
  });

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: passwordComplexity,
  phone: Joi.string()
    .pattern(/^\+?[0-9]{7,15}$/)
    .required(),
  role: Joi.string().valid('patient', 'doctor').required(), // admins are never self-registered
  // Patient-specific
  dateOfBirth: Joi.date().less('now').when('role', {
    is: 'patient',
    then: Joi.required(),
  }),
  gender: Joi.string()
    .valid('male', 'female', 'other', 'prefer_not_to_say')
    .when('role', { is: 'patient', then: Joi.required() }),
  emergencyContact: Joi.object({
    name: Joi.string().required(),
    relationship: Joi.string().required(),
    phone: Joi.string()
      .pattern(/^\+?[0-9]{7,15}$/)
      .required(),
  }).when('role', { is: 'patient', then: Joi.required() }),
  // Doctor-specific
  specialization: Joi.string().when('role', { is: 'doctor', then: Joi.required() }),
  licenseNumber: Joi.string().when('role', { is: 'doctor', then: Joi.required() }),
  department: Joi.string().hex().length(24).when('role', {
    is: 'doctor',
    then: Joi.required(),
  }),
  consultationFee: Joi.number().min(0).when('role', {
    is: 'doctor',
    then: Joi.required(),
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required(),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required(),
  password: passwordComplexity,
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: passwordComplexity,
});

module.exports = {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
};
