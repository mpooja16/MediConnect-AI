const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const AppError = require('../../utils/AppError');
const systemConfigService = require('./systemConfig.service');
const authRepository = require('../auth/auth.repository');
const User = require('../users/user.model');

exports.getSystemConfig = catchAsync(async (req, res) => {
  const config = await systemConfigService.get();
  sendSuccess(res, { data: { config } });
});

exports.updateSystemConfig = catchAsync(async (req, res) => {
  const config = await systemConfigService.update(req.body, req.user.id);
  sendSuccess(res, { message: 'System configuration updated', data: { config } });
});

/**
 * The ONLY way an admin account can be created — by an existing admin,
 * never through public /auth/register (Part 4).
 */
exports.createAdmin = catchAsync(async (req, res, next) => {
  const { name, email, password, phone } = req.body;

  const existing = await authRepository.findByEmail(email);
  if (existing) {
    return next(new AppError('An account with this email already exists', 409, 'EMAIL_TAKEN'));
  }

  const admin = await User.create({ name, email, password, phone, role: 'admin' });
  sendSuccess(res, {
    statusCode: 201,
    message: 'Admin account created',
    data: { user: admin.toSafeObject() },
  });
});