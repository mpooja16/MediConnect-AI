const catchAsync = require('../../utils/catchAsync');
const { sendSuccess } = require('../../utils/apiResponse');
const authService = require('./auth.service');
const { isProd } = require('../../config/env');

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProd,           // HTTPS only in production
  sameSite: isProd ? 'strict' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/api/v1/auth',    // scope cookie to auth endpoints only
};

exports.register = catchAsync(async (req, res, next) => {
  const { accessToken, refreshToken, user } = await authService.register(req.body);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: { accessToken, user },
  });
});

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  const deviceInfo = req.headers['user-agent'];

  const { accessToken, refreshToken, user } = await authService.login(email, password, deviceInfo);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  sendSuccess(res, {
    message: 'Login successful',
    data: { accessToken, user },
  });
});

exports.refreshToken = catchAsync(async (req, res, next) => {
  const oldRefreshToken = req.cookies.refreshToken;
  const { accessToken, refreshToken, user } = await authService.refreshAccessToken(oldRefreshToken);

  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
  sendSuccess(res, {
    message: 'Token refreshed',
    data: { accessToken, user },
  });
});

exports.logout = catchAsync(async (req, res, next) => {
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    await authService.logout(req.user.id, refreshToken);
  }
  res.clearCookie('refreshToken', { path: '/api/v1/auth' });
  sendSuccess(res, { message: 'Logged out successfully' });
});

exports.logoutAllDevices = catchAsync(async (req, res, next) => {
  await authService.logoutAllDevices(req.user.id);
  res.clearCookie('refreshToken', { path: '/api/v1/auth' });
  sendSuccess(res, { message: 'Logged out from all devices' });
});

exports.forgotPassword = catchAsync(async (req, res, next) => {
  await authService.forgotPassword(req.body.email);
  // Same message regardless of whether email exists — prevents enumeration
  sendSuccess(res, {
    message: 'If an account exists with this email, a reset link has been sent.',
  });
});

exports.resetPassword = catchAsync(async (req, res, next) => {
  const { token, password } = req.body;
  await authService.resetPassword(token, password);
  sendSuccess(res, { message: 'Password reset successful. Please log in with your new password.' });
});

exports.changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  await authService.changePassword(req.user.id, currentPassword, newPassword);
  res.clearCookie('refreshToken', { path: '/api/v1/auth' });
  sendSuccess(res, { message: 'Password changed. Please log in again.' });
});

exports.getMe = catchAsync(async (req, res, next) => {
  sendSuccess(res, { message: 'Current user retrieved', data: { user: req.user } });
});
