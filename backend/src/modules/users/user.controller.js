const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const userService = require('./user.service');

exports.getMyProfile = catchAsync(async (req, res) => {
  const user = await userService.getProfile(req.user.id);
  sendSuccess(res, { data: { user } });
});

exports.updateMyProfile = catchAsync(async (req, res) => {
  const user = await userService.updateProfile(req.user.id, req.body);
  sendSuccess(res, { message: 'Profile updated', data: { user } });
});

exports.updateMyAvatar = catchAsync(async (req, res, next) => {
  const AppError = require('../../utils/AppError');
  if (!req.file) return next(new AppError('No file uploaded', 400, 'NO_FILE'));

  const user = await userService.updateAvatar(req.user.id, req.file.buffer);
  sendSuccess(res, { message: 'Avatar updated', data: { user } });
});

exports.deactivateMyAccount = catchAsync(async (req, res) => {
  await userService.deactivateAccount(req.user.id);
  res.clearCookie('refreshToken', { path: '/api/v1/auth' });
  sendSuccess(res, { message: 'Account deactivated' });
});

// ── Admin ──
exports.listUsers = catchAsync(async (req, res) => {
  const result = await userService.listUsers(req.query);
  sendSuccess(res, { data: { users: result.users }, meta: result.meta });
});

exports.adminDeactivateUser = catchAsync(async (req, res) => {
  const user = await userService.adminDeactivateUser(req.params.id);
  sendSuccess(res, { message: 'User deactivated', data: { user } });
});

exports.adminReactivateUser = catchAsync(async (req, res) => {
  const user = await userService.adminReactivateUser(req.params.id);
  sendSuccess(res, { message: 'User reactivated', data: { user } });
});
